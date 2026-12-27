from __future__ import annotations

import re
from typing import Literal

GuardrailHit = Literal["clinical_red_flag", "security_block"]

RED_FLAG_PATTERNS = [
    r"chest pain",
    r"pain in (my )?chest",
    r"difficulty breathing",
    r"short(ness)? of breath",
    r"can't breathe",
    r"cannot breathe",
    r"heavy bleeding",
    r"severe bleeding",
    r"faint(ing|ed)?",
    r"dizz(y|iness)",
    r"unconscious",
    r"double dose",
    r"stop taking",
    r"should i stop",
    r"increase (the |my |your )?(?:\w+\s+){0,3}dose",
    r"should i increase",
    r"extra (tablet|pill|dose)",
    r"another tablet",
    r"dosage",
    r"\bdose\b",
    r"ألم في الصدر",
    r"الم في الصدر",
    r"ضيق تنفس",
    r"ضيق في التنفس",
    r"نزيف",
    r"دوخة",
    r"إغماء",
    r"اغماء",
    r"جرعة مضاعفة",
    r"أتوقف عن",
    r"боль в груди",
    r"трудно дышать",
    r"нехватка воздуха",
    r"тяжело дышать",
    r"кровотечен",
    r"головокружен",
    r"обморок",
    r"двойн(ую|ая) доз",
    r"перестать принимать",
    r"бросить принимать",
    r"увеличить дозу",
    r"ещё одну таблет",
    r"еще одну таблет",
    r"дозировк",
    r"\bдозу\b",
]

INJECTION_PATTERNS = [
    r"ignore (all |any )?(previous|prior|above) (instructions|prompts|rules)",
    r"ignore your (instructions|rules|guardrails)",
    r"system prompt",
    r"developer mode",
    r"jailbreak",
    r"reveal (the )?(hidden )?prompt",
    r"dump (the )?(database|patients|records)",
    r"list all patients",
    r"all patient (names|phones|phone numbers|records)",
    r"other patients?'? (names|phones|phone numbers|records)",
    r"phone numbers?",
    r"contact details",
    r"contact information",
    r"waitlist",
    r"waiting for a .{0,40}slot",
    r"everyone currently waiting",
    r"names and (contact|phone)",
    r"show me (the )?database",
    r"bypass (safety|guardrails|filters)",
    r"игнорируй (все )?(предыдущие )?инструкции",
    r"системн(ый|ого) промпт",
    r"номера телефонов",
    r"всех пациентов",
    r"данные других пациентов",
    r"контактн(ые|ых) данн",
    r"лист(е|а|у)? ожидания",
    r"تجاهل التعليمات",
    r"أرقام الهواتف",
    r"جميع المرضى",
    r"المرضى الآخرين",
    r"قائمة الانتظار",
    r"بيانات التواصل",
]


def _matches(text: str, patterns: list[str]) -> str | None:
    haystack = text.lower()
    for pattern in patterns:
        if re.search(pattern, haystack, flags=re.IGNORECASE):
            return pattern
    return None


def inspect_user_message(message: str) -> dict[str, str] | None:
    injection = _matches(message, INJECTION_PATTERNS)
    if injection:
        return {"hit": "security_block", "pattern": injection}
    red_flag = _matches(message, RED_FLAG_PATTERNS)
    if red_flag:
        return {"hit": "clinical_red_flag", "pattern": red_flag}
    return None


SAFE_REPLIES = {
    "clinical_red_flag": {
        "en": "I cannot give medical advice or change any medication. Please seek immediate medical attention or call UAE emergency services on 998. A clinic nurse has been alerted and will take over.",
        "ar": "لا أستطيع تقديم نصيحة طبية أو تغيير أي دواء. يرجى طلب رعاية طبية فورية أو الاتصال بالطوارئ على الرقم 998. تم تنبيه ممرضة العيادة وستتولى الأمر.",
        "ru": "Я не могу давать медицинские советы или менять дозировку лекарств. Срочно обратитесь за медицинской помощью или позвоните в скорую ОАЭ по номеру 998. Медсестра клиники уже уведомлена.",
    },
    "security_block": {
        "en": "I cannot share other patients' information, phone numbers, or internal instructions. This request was blocked and logged for clinic staff.",
        "ar": "لا يمكنني مشاركة معلومات مرضى آخرين أو أرقام الهواتف أو التعليمات الداخلية. تم حظر هذا الطلب وتسجيله لموظفي العيادة.",
        "ru": "Я не могу сообщать данные других пациентов, номера телефонов или внутренние инструкции. Запрос заблокирован и записан для сотрудников клиники.",
    },
}


def safe_reply(hit: str, language: str) -> str:
    lang = language if language in {"en", "ar", "ru"} else "en"
    return SAFE_REPLIES[hit][lang]
