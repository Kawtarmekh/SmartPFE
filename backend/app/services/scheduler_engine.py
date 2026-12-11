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
    DefenseStatus, RoomRequest, RequestStatus, Alert, AlertType, LevelRule
)
from app.services.similarity_service import compute_similarity


def _to_minutes(hhmm: str) -> int:
    h, m = map(int, hhmm.split(":"))
    return h * 60 + m


def times_overlap(start_a: str, end_a: str, start_b: str, end_b: str, buffer_minutes: int = 0) -> bool:
    """
    Vérifie si deux créneaux horaires se chevauchent :
    début_A < fin_B + marge ET fin_A + marge > début_B.
    Les créneaux qui se suivent exactement (ex: 9h-11h puis 11h-13h avec buffer=0) ne se chevauchent pas.
    """
    sa = _to_minutes(start_a)
    ea = _to_minutes(end_a) + buffer_minutes
    sb = _to_minutes(start_b)
    eb = _to_minutes(end_b) + buffer_minutes
    return sa < eb and ea > sb


def add_minutes_hhmm(hhmm: str, minutes: int) -> str:
    total = _to_minutes(hhmm) + minutes
    return f"{total // 60:02d}:{total % 60:02d}"


class ZeroConflictScheduler:
    def __init__(self, db: Session):
        self.db = db

    def get_candidate_projects(self, level: Optional[str] = None) -> List[Project]:
        """Fetch all projects that have Quitus granted and do not already have a scheduled defense."""
        q = self.db.query(Project).filter(
            Project.quitus_granted == True,
            Project.is_abandoned == False,
            ~Project.id.in_(
                self.db.query(DefenseSession.project_id).filter(
                    DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
                )
            )
        )
        if level:
            q = q.filter(Project.level == level)
        return q.all()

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

    def check_room_overlap(
        self,
        room_id: int,
        date_str: str,
        start_time: str,
        end_time: str,
        buffer_minutes: int = 0,
        exclude_defense_id: Optional[int] = None,
        exclude_request_id: Optional[int] = None,
    ) -> Optional[str]:
        """
        Vérifie dans une même transaction l'absence de chevauchement pour une salle et une date données
        (contre les soutenances planifiées et les demandes approuvées/en attente avec salle choisie).
        """
        defenses = self.db.query(DefenseSession).filter(
            DefenseSession.room_id == room_id,
            DefenseSession.date == date_str,
            DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
        ).all()
        for d in defenses:
            if exclude_defense_id and d.id == exclude_defense_id:
                continue
            if times_overlap(start_time, end_time, d.start_time, d.end_time, buffer_minutes):
                return f"Salle déjà occupée de {d.start_time} à {d.end_time} (Soutenance #{d.id})."

        room_reqs = self.db.query(RoomRequest).filter(
            RoomRequest.preferred_room_id == room_id,
            RoomRequest.date == date_str,
            RoomRequest.status.in_([RequestStatus.APPROVED, RequestStatus.PENDING]),
        ).all()
        for rr in room_reqs:
            if exclude_request_id and rr.id == exclude_request_id:
                continue
            rr_end = add_minutes_hhmm(rr.start_time, rr.duration_minutes)
            if times_overlap(start_time, end_time, rr.start_time, rr_end, buffer_minutes):
                return f"Salle déjà réservée de {rr.start_time} à {rr_end} par un autre professeur."
        return None

    def schedule_all(
        self,
        start_date: str,
        end_date: str,
        max_defenses_per_day: int = 6,
        slot_duration_minutes: int = 60,
        daily_start_time: str = "08:30",
        daily_end_time: str = "17:30",
        level: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Runs the zero-conflict scheduling algorithm.
        Enforces:
        - R7: Only quitus projects
        - R8: Zero room double-booking (interval overlap) & zero professor time conflict
        - R9: Max daily defenses per professor
        - R11: Tripartite jury (President, Rapporteur, Encadrant - all distinct)
        """
        projects = self.get_candidate_projects(level=level)
        rooms = self.get_available_rooms()
        professors = self.get_available_professors()

        if not projects:
            return {"status": "ok", "message": "Aucun projet avec Quitus en attente de soutenance.", "scheduled_count": 0}

        if not rooms:
            return {"status": "error", "message": "Aucune salle disponible.", "scheduled_count": 0}

        if len(professors) < 3:
            return {"status": "error", "message": "Au moins 3 professeurs sont requis pour former les jurys tripartites.", "scheduled_count": 0}

        slots = self.generate_slots(
            start_date,
            end_date,
            daily_start=daily_start_time,
            daily_end=daily_end_time,
            slot_minutes=slot_duration_minutes,
        )

        # Build interval tracking maps for existing scheduled defenses
        existing_defenses = self.db.query(DefenseSession).filter(
            DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
        ).all()

        room_intervals: Dict[Tuple[int, str], List[Tuple[str, str]]] = {}  # (room_id, date) -> [(s, e)]
        prof_intervals: Dict[Tuple[int, str], List[Tuple[str, str]]] = {}  # (prof_id, date) -> [(s, e)]
        prof_daily_count: Dict[Tuple[str, int], int] = {}  # (date, prof_id) -> count

        for d in existing_defenses:
            room_intervals.setdefault((d.room_id, d.date), []).append((d.start_time, d.end_time))
            for jm in d.jury_members:
                prof_intervals.setdefault((jm.professor_id, d.date), []).append((d.start_time, d.end_time))
                prof_daily_count[(d.date, jm.professor_id)] = prof_daily_count.get((d.date, jm.professor_id), 0) + 1

        newly_scheduled = []
        conflicts = []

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

                # 1. Check if supervisor is available in this interval & daily quota
                sup_intervals = prof_intervals.get((supervisor.id, date_str), [])
                if any(times_overlap(start_time, end_time, s, e) for s, e in sup_intervals):
                    continue
                effective_limit = min(supervisor.max_defenses_per_day or max_defenses_per_day, max_defenses_per_day)
                if prof_daily_count.get((date_str, supervisor.id), 0) >= effective_limit:
                    continue

                # 2. Find an available room with no overlap
                chosen_room = None
                for room in rooms:
                    r_ints = room_intervals.get((room.id, date_str), [])
                    if not any(times_overlap(start_time, end_time, s, e) for s, e in r_ints):
                        chosen_room = room
                        break

                if not chosen_room:
                    continue

                # 3. Find 2 other distinct professors (President and Rapporteur)
                candidate_jury = []
                for p in professors:
                    if p.id == supervisor.id:
                        continue
                    p_ints = prof_intervals.get((p.id, date_str), [])
                    if any(times_overlap(start_time, end_time, s, e) for s, e in p_ints):
                        continue
                    p_limit = min(p.max_defenses_per_day or max_defenses_per_day, max_defenses_per_day)
                    if prof_daily_count.get((date_str, p.id), 0) >= p_limit:
                        continue
                    candidate_jury.append(p)

                if len(candidate_jury) < 2:
                    continue

                candidate_jury.sort(key=lambda p: prof_daily_count.get((date_str, p.id), 0))
                president = candidate_jury[0]
                rapporteur = candidate_jury[1]

                defense = DefenseSession(
                    project_id=proj.id,
                    room_id=chosen_room.id,
                    date=date_str,
                    start_time=start_time,
                    end_time=end_time,
                    duration_minutes=slot_duration_minutes,
                    status=DefenseStatus.SCHEDULED
                )
                self.db.add(defense)
                self.db.flush()

                jm_pres = JuryMember(defense_id=defense.id, professor_id=president.id, role=JuryRole.PRESIDENT)
                jm_rapp = JuryMember(defense_id=defense.id, professor_id=rapporteur.id, role=JuryRole.RAPPORTEUR)
                jm_sup = JuryMember(defense_id=defense.id, professor_id=supervisor.id, role=JuryRole.SUPERVISOR)
                self.db.add_all([jm_pres, jm_rapp, jm_sup])

                room_intervals.setdefault((chosen_room.id, date_str), []).append((start_time, end_time))
                for pid in (supervisor.id, president.id, rapporteur.id):
                    prof_intervals.setdefault((pid, date_str), []).append((start_time, end_time))
                    prof_daily_count[(date_str, pid)] = prof_daily_count.get((date_str, pid), 0) + 1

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
        """Validates manual drag-and-drop or form assignment against R8, R9, R11 rules."""
        prof_ids = {president_id, rapporteur_id, supervisor_id}
        if len(prof_ids) < 3:
            return False, "Le jury tripartite doit comporter 3 professeurs distincts (Président, Rapporteur, Encadrant)."

        overlap_err = self.check_room_overlap(
            room_id, date_str, start_time, end_time,
            exclude_defense_id=existing_defense_id
        )
        if overlap_err:
            return False, f"Conflit de salle : {overlap_err}"

        for pid in prof_ids:
            prof_defenses = self.db.query(DefenseSession).join(JuryMember).filter(
                JuryMember.professor_id == pid,
                DefenseSession.date == date_str,
                DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
            ).all()
            for pd in prof_defenses:
                if existing_defense_id and pd.id == existing_defense_id:
                    continue
                if times_overlap(start_time, end_time, pd.start_time, pd.end_time):
                    prof = self.db.query(User).filter(User.id == pid).first()
                    pname = prof.full_name if prof else f"ID {pid}"
                    return False, f"Conflit d'horaire : Pr. {pname} participe déjà à une soutenance de {pd.start_time} à {pd.end_time}."

        return True, None
