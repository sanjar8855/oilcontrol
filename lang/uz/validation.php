<?php

// Asosiy validatsiya xabarlari (sayt va Telegram mini app uchun).
return [
    'required' => 'Bu maydon to\'ldirilishi shart.',
    'required_unless' => 'Bu maydon to\'ldirilishi shart.',
    'string' => 'Matn kiriting.',
    'numeric' => 'Son kiriting.',
    'integer' => 'Butun son kiriting.',
    'boolean' => 'Noto\'g\'ri qiymat.',
    'date' => 'Sanani to\'g\'ri kiriting.',
    'date_format' => 'Sana formati noto\'g\'ri.',
    'after_or_equal' => 'Sana :date dan oldin bo\'lmasligi kerak.',
    'email' => 'Email manzilini to\'g\'ri kiriting.',
    'unique' => 'Bu qiymat allaqachon mavjud.',
    'exists' => 'Tanlangan qiymat topilmadi.',
    'in' => 'Tanlangan qiymat noto\'g\'ri.',
    'confirmed' => 'Tasdiqlash mos kelmadi.',
    'current_password' => 'Joriy parol noto\'g\'ri.',
    'array' => 'Kamida bitta qator kiriting.',
    'min' => [
        'numeric' => 'Qiymat :min dan kam bo\'lmasligi kerak.',
        'string' => 'Kamida :min ta belgi kiriting.',
        'array' => 'Kamida :min ta element tanlang.',
    ],
    'max' => [
        'numeric' => 'Qiymat :max dan oshmasligi kerak.',
        'string' => 'Ko\'pi bilan :max ta belgi.',
        'array' => 'Ko\'pi bilan :max ta element.',
    ],
    'password' => [
        'letters' => 'Parolda kamida bitta harf bo\'lishi kerak.',
        'mixed' => 'Parolda katta va kichik harflar bo\'lishi kerak.',
        'numbers' => 'Parolda kamida bitta raqam bo\'lishi kerak.',
        'symbols' => 'Parolda kamida bitta belgi bo\'lishi kerak.',
        'uncompromised' => 'Bu parol xavfsiz emas, boshqasini tanlang.',
    ],
    'attributes' => [],
];
