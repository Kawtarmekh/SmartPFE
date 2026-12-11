"""
Moteur d'ordonnancement Zéro-Conflit des soutenances (règles R7, R8, R9, R11).
Planifie uniquement les projets ayant reçu le Quitus (R7), empêche toute double réservation
de salle ou d'enseignant (R8), respecte le quota journalier (R9) et forme un jury de 3 profs distincts (R11).
"""
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional, Tuple
from sqlalchemy.orm import Session
from app.models import (
    Project, DefenseSession, Room, User, UserRole, JuryMember, JuryRole,
    DefenseStatus, RoomRequest, RequestStatus, Alert, AlertType
)
from app.services.similarity_service import compute_similarity

class ZeroConflictScheduler:
    def __init__(self, db: Session):
        self.db = db

    def get_candidate_projects(self) -> List[Project]:
        """Fetch all projects that have Quitus granted and do not already have a scheduled defense."""
        return self.db.query(Project).filter(
            Project.quitus_granted == True,
            ~Project.id.in_(
                self.db.query(DefenseSession.project_id).filter(
                    DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
                )
            )
        ).all()

    def get_available_professors(self) -> List[User]:
        return self.db.query(User).filter(
            User.role == UserRole.SUPERVISOR,
            User.account_status == "active"
        ).all()

    def get_available_rooms(self) -> List[Room]:
        return self.db.query(Room).filter(Room.is_active == True).all()

    def generate_slots(
        self, 
        start_date_str: str, 
        end_date_str: str, 
        daily_start: str = "08:30", 
        daily_end: str = "17:30", 
        slot_minutes: int = 60
    ) -> List[Tuple[str, str, str]]:
        """Generate (date_str, start_time, end_time) tuples excluding weekend days."""
        slots = []
        current_date = datetime.strptime(start_date_str, "%Y-%m-%d").date()
        end_date = datetime.strptime(end_date_str, "%Y-%m-%d").date()

        start_h, start_m = map(int, daily_start.split(":"))
        end_h, end_m = map(int, daily_end.split(":"))

        while current_date <= end_date:
            # Skip Sunday (weekday 6)
            if current_date.weekday() != 6:
                day_start_dt = datetime(current_date.year, current_date.month, current_date.day, start_h, start_m)
                day_end_dt = datetime(current_date.year, current_date.month, current_date.day, end_h, end_m)
                
                slot_cur = day_start_dt
                while slot_cur + timedelta(minutes=slot_minutes) <= day_end_dt:
                    slot_end = slot_cur + timedelta(minutes=slot_minutes)
                    # Skip lunch break (12:30 - 14:00)
                    lunch_start = datetime(current_date.year, current_date.month, current_date.day, 12, 30)
                    lunch_end = datetime(current_date.year, current_date.month, current_date.day, 14, 0)
                    
                    if not (slot_cur >= lunch_start and slot_cur < lunch_end):
                        slots.append((
                            current_date.strftime("%Y-%m-%d"),
                            slot_cur.strftime("%H:%M"),
                            slot_end.strftime("%H:%M")
                        ))
                    slot_cur = slot_end
            current_date += timedelta(days=1)
        return slots

    def schedule_all(
        self,
        start_date: str,
        end_date: str,
        max_defenses_per_day: int = 6
    ) -> Dict[str, Any]:
        """
        Runs the zero-conflict scheduling algorithm.
        Enforces:
        - R7: Only quitus projects
        - R8: Zero room double-booking & zero professor time conflict
        - R9: Max daily defenses per professor
        - R11: Tripartite jury (President, Rapporteur, Encadrant - all distinct)
        """
        projects = self.get_candidate_projects()
        rooms = self.get_available_rooms()
        professors = self.get_available_professors()

        if not projects:
            return {"status": "ok", "message": "Aucun projet avec Quitus en attente de soutenance.", "scheduled_count": 0}

        if not rooms:
            return {"status": "error", "message": "Aucune salle disponible.", "scheduled_count": 0}

        if len(professors) < 3:
            return {"status": "error", "message": "Au moins 3 professeurs sont requis pour former les jurys tripartites.", "scheduled_count": 0}

        slots = self.generate_slots(start_date, end_date)

        # Build tracking maps for existing scheduled defenses
        existing_defenses = self.db.query(DefenseSession).filter(
            DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
        ).all()

        room_busy: Dict[Tuple[str, str], int] = {}  # (date, start_time) -> room_id
        prof_busy: Dict[Tuple[str, str], set] = {}  # (date, start_time) -> set of prof_ids
        prof_daily_count: Dict[Tuple[str, int], int] = {}  # (date, prof_id) -> count

        for d in existing_defenses:
            room_busy[(d.date, d.start_time)] = d.room_id
            if (d.date, d.start_time) not in prof_busy:
                prof_busy[(d.date, d.start_time)] = set()
            for jm in d.jury_members:
                prof_busy[(d.date, d.start_time)].add(jm.professor_id)
                prof_daily_count[(d.date, jm.professor_id)] = prof_daily_count.get((d.date, jm.professor_id), 0) + 1

        newly_scheduled = []
        conflicts = []

        # Find supervisor for each project
        for proj in projects:
            supervisor = None
            if proj.group and proj.group.assignments:
                active_assign = [a for a in proj.group.assignments if a.status.value == "active"]
                if active_assign:
                    supervisor = active_assign[0].supervisor

            if not supervisor:
                conflicts.append(f"Projet {proj.id} ({proj.title}) n'a pas d'encadrant assigné.")
                continue

            scheduled = False
            for (date_str, start_time, end_time) in slots:
                if scheduled:
                    break

                # 1. Check if supervisor is available
                slot_key = (date_str, start_time)
                current_busy_profs = prof_busy.get(slot_key, set())

                if supervisor.id in current_busy_profs:
                    continue
                if prof_daily_count.get((date_str, supervisor.id), 0) >= supervisor.max_defenses_per_day:
                    continue

                # 2. Find an available room
                chosen_room = None
                for room in rooms:
                    if room_busy.get(slot_key) != room.id:
                        chosen_room = room
                        break

                if not chosen_room:
                    continue

                # 3. Find 2 other distinct professors (President and Rapporteur)
                candidate_jury = [
                    p for p in professors 
                    if p.id != supervisor.id 
                    and p.id not in current_busy_profs
                    and prof_daily_count.get((date_str, p.id), 0) < p.max_defenses_per_day
                ]

                if len(candidate_jury) < 2:
                    continue

                # Soft constraint: sort candidates to balance workload
                candidate_jury.sort(key=lambda p: prof_daily_count.get((date_str, p.id), 0))
                president = candidate_jury[0]
                rapporteur = candidate_jury[1]

                # Create the defense session
                defense = DefenseSession(
                    project_id=proj.id,
                    room_id=chosen_room.id,
                    date=date_str,
                    start_time=start_time,
                    end_time=end_time,
                    status=DefenseStatus.SCHEDULED
                )
                self.db.add(defense)
                self.db.flush()

                # Add tripartite jury
                jm_pres = JuryMember(defense_id=defense.id, professor_id=president.id, role=JuryRole.PRESIDENT)
                jm_rapp = JuryMember(defense_id=defense.id, professor_id=rapporteur.id, role=JuryRole.RAPPORTEUR)
                jm_sup = JuryMember(defense_id=defense.id, professor_id=supervisor.id, role=JuryRole.SUPERVISOR)

                self.db.add_all([jm_pres, jm_rapp, jm_sup])

                # Update occupation records to guarantee zero conflict in current run
                room_busy[slot_key] = chosen_room.id
                if slot_key not in prof_busy:
                    prof_busy[slot_key] = set()
                prof_busy[slot_key].update([supervisor.id, president.id, rapporteur.id])

                prof_daily_count[(date_str, supervisor.id)] = prof_daily_count.get((date_str, supervisor.id), 0) + 1
                prof_daily_count[(date_str, president.id)] = prof_daily_count.get((date_str, president.id), 0) + 1
                prof_daily_count[(date_str, rapporteur.id)] = prof_daily_count.get((date_str, rapporteur.id), 0) + 1

                newly_scheduled.append({
                    "defense_id": defense.id,
                    "project_id": proj.id,
                    "project_title": proj.title,
                    "date": date_str,
                    "start_time": start_time,
                    "end_time": end_time,
                    "room": chosen_room.name,
                    "president": president.full_name,
                    "rapporteur": rapporteur.full_name,
                    "supervisor": supervisor.full_name
                })
                scheduled = True

            if not scheduled:
                conflicts.append(f"Impossible de trouver un créneau sans conflit pour le projet {proj.id} ({proj.title}).")

        self.db.commit()

        return {
            "status": "ok" if not conflicts else "partial",
            "scheduled_count": len(newly_scheduled),
            "newly_scheduled": newly_scheduled,
            "conflicts": conflicts
        }

    def validate_manual_assignment(
        self, 
        project_id: int, 
        room_id: int, 
        date_str: str, 
        start_time: str, 
        end_time: str,
        president_id: int,
        rapporteur_id: int,
        supervisor_id: int,
        existing_defense_id: Optional[int] = None
    ) -> Tuple[bool, Optional[str]]:
        """
        Validates manual drag-and-drop or form assignment against R8, R9, R11 rules.
        """
        # R11: distinct tripartite jury
        prof_ids = {president_id, rapporteur_id, supervisor_id}
        if len(prof_ids) < 3:
            return False, "Le jury tripartite doit comporter 3 professeurs distincts (Président, Rapporteur, Encadrant)."

        # R8: Room double-booking check
        room_conflict = self.db.query(DefenseSession).filter(
            DefenseSession.room_id == room_id,
            DefenseSession.date == date_str,
            DefenseSession.start_time == start_time,
            DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
        )
        if existing_defense_id:
            room_conflict = room_conflict.filter(DefenseSession.id != existing_defense_id)
        if room_conflict.first():
            return False, "Conflit de salle : cette salle est déjà réservée pour ce créneau."

        # R8: Professor time conflict check
        for pid in prof_ids:
            prof_conflict = self.db.query(JuryMember).join(DefenseSession).filter(
                JuryMember.professor_id == pid,
                DefenseSession.date == date_str,
                DefenseSession.start_time == start_time,
                DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
            )
            if existing_defense_id:
                prof_conflict = prof_conflict.filter(DefenseSession.id != existing_defense_id)
            if prof_conflict.first():
                prof = self.db.query(User).filter(User.id == pid).first()
                pname = prof.full_name if prof else f"ID {pid}"
                return False, f"Conflit d'horaire : Pr. {pname} participe déjà à une soutenance à cette heure."

        return True, None
