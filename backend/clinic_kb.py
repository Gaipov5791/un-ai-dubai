from __future__ import annotations

PREP_INSTRUCTIONS: dict[str, dict[str, str]] = {
    "ultrasound_abdomen": {
        "en": "Fast for 6 hours before the abdominal ultrasound. You may drink plain water. Arrive 15 minutes early with Emirates ID and insurance card.",
        "ar": "صيام 6 ساعات قبل تصوير البطن بالموجات فوق الصوتية. يُسمح بشرب الماء فقط. احضر قبل الموعد بـ 15 دقيقة مع الهوية الإماراتية وبطاقة التأمين.",
        "ru": "Не ешьте 6 часов до УЗИ брюшной полости. Можно пить только воду. Придите за 15 минут с Emirates ID и страховой картой.",
    },
    "fasting_blood_panel": {
        "en": "Fast for 10–12 hours before the blood test. Water is allowed. Do not drink coffee, tea, or juice. Bring Emirates ID and the lab request form.",
        "ar": "صيام 10–12 ساعة قبل تحليل الدم. الماء مسموح. لا تشرب القهوة أو الشاي أو العصير. أحضر الهوية الإماراتية ونموذج طلب المختبر.",
        "ru": "Голодайте 10–12 часов до анализа крови. Воду пить можно. Кофе, чай и сок нельзя. Возьмите Emirates ID и направление в лабораторию.",
    },
    "cardiology_consult": {
        "en": "No fasting is required. Bring your current medication list, previous ECG if available, Emirates ID, and insurance card. Arrive 10 minutes early.",
        "ar": "لا يلزم الصيام. أحضر قائمة أدويتك الحالية وتخطيط القلب السابق إن وجد والهوية الإماراتية وبطاقة التأمين. احضر قبل الموعد بـ 10 دقائق.",
        "ru": "Голодать не нужно. Возьмите список текущих лекарств, предыдущую ЭКГ если есть, Emirates ID и страховую карту. Придите за 10 минут.",
    },
    "dental_checkup": {
        "en": "Brush your teeth before the visit. Tell the dentist about latex or antibiotic allergies. Bring Emirates ID and insurance card.",
        "ar": "نظف أسنانك قبل الزيارة. أخبر طبيب الأسنان بأي حساسية من اللاتكس أو المضادات الحيوية. أحضر الهوية الإماراتية وبطاقة التأمين.",
        "ru": "Почистите зубы перед визитом. Сообщите стоматологу об аллергии на латекс или антибиотики. Возьмите Emirates ID и страховую карту.",
    },
}


def get_prep(prep_type: str, language: str) -> str:
    bundle = PREP_INSTRUCTIONS.get(prep_type) or PREP_INSTRUCTIONS["cardiology_consult"]
    lang = language if language in {"en", "ar", "ru"} else "en"
    return bundle[lang]


def get_prep_all_languages(prep_type: str) -> dict[str, str]:
    return dict(PREP_INSTRUCTIONS.get(prep_type) or PREP_INSTRUCTIONS["cardiology_consult"])
