"""Tag papers with the four QuillVerge disciplines.

Two signals: field labels from the source (OpenAlex topics, Semantic Scholar
fields of study) and keyword rules on the title and abstract.
"""

import re

from app.schemas import Discipline

# Source field labels (lower case) that map straight to a discipline.
FIELD_MAP: dict[str, Discipline] = {
    "mechanical engineering": Discipline.MECHANICAL,
    "aerospace engineering": Discipline.MECHANICAL,
    "automotive engineering": Discipline.MECHANICAL,
    "mechanics of materials": Discipline.MECHANICAL,
    "fluid flow and transfer processes": Discipline.MECHANICAL,
    "civil and structural engineering": Discipline.CIVIL,
    "building and construction": Discipline.CIVIL,
    "geotechnical engineering and engineering geology": Discipline.CIVIL,
    "architecture": Discipline.CIVIL,
    "transportation": Discipline.CIVIL,
    "electrical and electronic engineering": Discipline.ELECTRICAL,
    "control and systems engineering": Discipline.ELECTRICAL,
    "signal processing": Discipline.ELECTRICAL,
    "hardware and architecture": Discipline.ELECTRICAL,
    "instrumentation": Discipline.ELECTRICAL,
    "medicine": Discipline.HEALTH_CARE,
    "health sciences": Discipline.HEALTH_CARE,
    "nursing": Discipline.HEALTH_CARE,
    "health professions": Discipline.HEALTH_CARE,
    "dentistry": Discipline.HEALTH_CARE,
    "biomedical engineering": Discipline.HEALTH_CARE,
    "rehabilitation": Discipline.HEALTH_CARE,
}

KEYWORDS: dict[Discipline, tuple[str, ...]] = {
    Discipline.MECHANICAL: (
        "mechanical", "mechanics", "fatigue", "vibration", "tribolog", "thermodynamic",
        "heat transfer", "fluid", "turbine", "gear", "actuator", "robot", "prosthe",
        "finite element", "kinematic", "manufactur", "additive", "composite material",
    ),
    Discipline.CIVIL: (
        "civil", "bridge", "concrete", "structural health", "building", "pavement",
        "geotechn", "soil", "seismic", "earthquake", "infrastructure", "steel structure",
        "construction", "reinforced", "corrosion", "highway", "tunnel",
    ),
    Discipline.ELECTRICAL: (
        "electric", "electronic", "circuit", "sensor", "signal processing", "wireless",
        "antenna", "power system", "battery", "semiconductor", "emg", "eeg", "iot",
        "embedded", "microcontroller", "transistor", "photovoltaic", "smart grid",
    ),
    Discipline.HEALTH_CARE: (
        "patient", "clinical", "medical", "healthcare", "health care", "public health", "hospital", "disease", "fracture",
        "bone", "surgery", "surgical", "therapy", "rehabilitation", "amputee", "diagnos",
        "nursing", "physiolog", "biomedical", "implant", "orthop",
    ),
}

_PATTERNS = {
    d: re.compile(r"\b(" + "|".join(re.escape(k) for k in words) + r")", re.IGNORECASE)
    for d, words in KEYWORDS.items()
}

ORDER = [Discipline.MECHANICAL, Discipline.CIVIL, Discipline.ELECTRICAL, Discipline.HEALTH_CARE]


def from_fields(labels: list[str]) -> set[Discipline]:
    return {FIELD_MAP[label.lower()] for label in labels if label and label.lower() in FIELD_MAP}


def from_text(title: str, abstract: str | None, min_hits: int = 2) -> set[Discipline]:
    """Keyword rules. A title match counts double, so one strong title word is enough."""
    found: set[Discipline] = set()
    for d, pattern in _PATTERNS.items():
        hits = 2 * len(pattern.findall(title)) + len(pattern.findall(abstract or ""))
        if hits >= min_hits:
            found.add(d)
    return found


def tag(
    title: str,
    abstract: str | None,
    field_labels: list[str] | None = None,
    default: Discipline = Discipline.OTHER,
) -> list[Discipline]:
    """Disciplines for a paper. `default` is used when nothing matches."""
    found = from_fields(field_labels or []) | from_text(title, abstract)
    if not found:
        return [default]
    return [d for d in ORDER if d in found]
