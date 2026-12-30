# راهنمای بندهای «تأملات»

> این فایل برای دستیار (یا آدم) بعدی است. پیش از افزودن بند تازه آن را کامل بخوان و بدون پرسیدن توضیح، همین روال را اجرا کن.

## وضعیت
- بندهای موجود: ۱ تا 200. بندِ بعدی: 201.
- فایل داده: `AAI-Suite/src/js/app/book.json` (سایت و ویجت اندروید هر دو از همین می‌خوانند).

## وقتی گفته شد «۲۰۱ تا ۳۰۰ را برو» (یا هر بازه‌ی دیگر)
1. بندهای تازه را به **انتهای** `book.json` اضافه کن؛ بندهای قبلی را تغییر نده و جابه‌جا نکن.
2. قالب هر بند: `{"ref":"کتاب ۲، بند ۱","text":"<فارسی>","en":"<انگلیسی>"}` (ارقام ref فارسی).
3. انگلیسی: ترجمه‌ی George Long، عیناً از منبع (از حافظه ننویس):
   `https://raw.githubusercontent.com/standardebooks/marcus-aurelius_meditations_george-long/master/src/epub/text/book-N.xhtml` (N از ۱ تا ۱۲، هر `<p>` یک بند).
4. فارسی: ترجمه‌ی روان و ادبی از همان متن انگلیسی، با لحن بندهای قبلی.
5. تکرار نباشد: **متن انگلیسی** را مقایسه کن، نه فقط شماره را. شماره‌ی پاراگراف منبع همیشه با شماره‌ی رایجِ بند یکی نیست (ستون‌های جدول زیر).
6. همین فایل را هم به‌روز کن (وضعیت و جدول).
7. **فایل json تنها تحویل نده.** یک zip بده با ساختار پوشه‌ی پروژه (`AAI-Suite/src/js/app/book.json` و `AAI-Suite/QUOTES.md`) تا در ریشه‌ی پروژه extract شود.

## روال انتشار (کاربر انجام می‌دهد)
1. extract کردن zip در ریشه‌ی پروژه و جایگزینی فایل‌ها.
2. اجرای `./publish.sh` در Git Bash (format، build، verify، commit و push).
3. سایت خودکار منتشر می‌شود و APK ویجت هم خودکار ساخته و روی release `widget-v0.1` جایگزین می‌شود.
- کلید امضای APK در secret با نام `DEBUG_KEYSTORE_BASE64` ثبت شده؛ دوباره نساز.
- مخزن: `amin3200/AI-TOOLS`.

## بندهای استفاده‌شده
| شماره | ref | پاراگراف منبع | آغاز متن |
|---|---|---|---|
| 1 | کتاب ۲، بند ۱ | 2.1 | Begin the morning by saying to thyself, |
| 2 | کتاب ۴، بند ۳ | 4.3 | Men seek retreats for themselves, houses in |
| 3 | کتاب ۴، بند ۱۷ | 4.18 | Do not act as if thou wert |
| 4 | کتاب ۵، بند ۱ | 5.1 | In the morning when thou risest unwillingly, |
| 5 | کتاب ۶، بند ۶ | 6.6 | The best way of avenging thyself is |
| 6 | کتاب ۷، بند ۵۹ | 7.60 | Look within. Within is the fountain of |
| 7 | کتاب ۸، بند ۴۷ | 8.49 | If thou art pained by any external |
| 8 | کتاب ۲، بند ۱۱ | 2.11 | Since it is possible that thou mayest |
| 9 | کتاب ۲، بند ۱۴ | 2.14 | No man loses any other life than |
| 10 | کتاب ۳، بند ۱۰ | 3.10 | Throwing away then all things, hold to |
| 11 | کتاب ۴، بند ۷ | 4.8 | Take away thy opinion, and then there |
| 12 | کتاب ۴، بند ۴۳ | 4.45 | Time is like a river made up |
| 13 | کتاب ۴، بند ۴۹ | 4.51 | Be like the promontory against which the |
| 14 | کتاب ۵، بند ۱۶ | 5.16 | Such as are thy habitual thoughts, such |
| 15 | کتاب ۵، بند ۲۰ | 5.20 | The mind converts and changes every hindrance |
| 16 | کتاب ۶، بند ۲۱ | 6.21 | If any man is able to convince |
| 17 | کتاب ۶، بند ۳۰ | 6.30 | Take care that thou art not made |
| 18 | کتاب ۶، بند ۴۸ | 6.47 | When thou wishest to delight thyself, think |
| 19 | کتاب ۶، بند ۵۴ | 6.53 | That which is not good for the |
| 20 | کتاب ۷، بند ۹ | 7.9 | All things are implicated with one another, |
| 21 | کتاب ۷، بند ۲۲ | 7.22 | It is peculiar to man to love |
| 22 | کتاب ۷، بند ۲۷ | 7.27 | Think not so much of what thou |
| 23 | کتاب ۷، بند ۴۷ | 7.46 | Look round at the courses of the |
| 24 | کتاب ۷، بند ۶۱ | 7.62 | The art of life is more like |
| 25 | کتاب ۷، بند ۶۹ | 7.70 | The perfection of moral character consists in |
| 26 | کتاب ۸، بند ۵۹ | 8.62 | Men exist for the sake of one |
| 27 | کتاب ۹، بند ۴ | 9.4 | He who does wrong does wrong against |
| 28 | کتاب ۹، بند ۵ | 9.5 | He often acts unjustly who does not |
| 29 | کتاب ۱۰، بند ۱۶ | 10.18 | No longer talk at all about the |
| 30 | کتاب ۱۲، بند ۱۷ | 12.20 | If it is not right, do not |
| 31 | کتاب ۲، بند ۸ | 2.8 | Through not observing what is in the |
| 32 | کتاب ۲، بند ۱۵ | 2.15 | Remember that all is opinion. |
| 33 | کتاب ۴، بند ۲ | 4.2 | Let no act be done without a |
| 34 | کتاب ۴، بند ۸ | 4.9 | That which does not make a man |
| 35 | کتاب ۴، بند ۱۳ | 4.14 | Hast thou reason? I have. - Why |
| 36 | کتاب ۴، بند ۱۵ | 4.16 | Many grains of frankincense on the same |
| 37 | کتاب ۴، بند ۱۸ | 4.19 | How much trouble he avoids who does |
| 38 | کتاب ۴، بند ۳۵ | 4.37 | Everything is only for a day, both |
| 39 | کتاب ۴، بند ۴۲ | 4.44 | It is no evil for things to |
| 40 | کتاب ۴، بند ۴۴ | 4.46 | Everything which happens is as familiar and |
| 41 | کتاب ۵، بند ۲ | 5.2 | How easy it is to repel and |
| 42 | کتاب ۵، بند ۱۷ | 5.17 | To seek what is impossible is madness: |
| 43 | کتاب ۵، بند ۱۸ | 5.18 | Nothing happens to any man which he |
| 44 | کتاب ۵، بند ۲۵ | 5.25 | Does another do me wrong? Let him |
| 45 | کتاب ۶، بند ۳ | 6.3 | Look within. Let neither the peculiar quality |
| 46 | کتاب ۶، بند ۱۱ | 6.11 | When thou hast been compelled by circumstances |
| 47 | کتاب ۶، بند ۱۹ | 6.19 | If a thing is difficult to be |
| 48 | کتاب ۶، بند ۲۲ | 6.22 | I do my duty: other things trouble |
| 49 | کتاب ۶، بند ۲۴ | 6.24 | Alexander the Macedonian and his groom by |
| 50 | کتاب ۶، بند ۲۹ | 6.29 | It is a shame for the soul |
| 51 | کتاب ۶، بند ۳۹ | 6.39 | Adapt thyself to the things with which |
| 52 | کتاب ۶، بند ۵۲ | 6.51 | It is in our power to have |
| 53 | کتاب ۶، بند ۵۳ | 6.52 | Accustom thyself to attend carefully to what |
| 54 | کتاب ۶، بند ۵۶ | 6.55 | How many together with whom I came |
| 55 | کتاب ۶، بند ۵۸ | 6.57 | No man will hinder thee from living |
| 56 | کتاب ۷، بند ۶ | 7.6 | How many after being celebrated by fame |
| 57 | کتاب ۷، بند ۷ | 7.7 | Be not ashamed to be helped; for |
| 58 | کتاب ۷، بند ۸ | 7.8 | Let not future things disturb thee, for |
| 59 | کتاب ۷، بند ۱۰ | 7.10 | Everything material soon disappears in the substance |
| 60 | کتاب ۷، بند ۱۵ | 7.15 | Whatever any one does or says, I |
| 61 | کتاب ۷، بند ۲۰ | 7.20 | One thing only troubles me, lest I |
| 62 | کتاب ۷، بند ۲۹ | 7.29 | Wipe out the imagination. Confine thyself to |
| 63 | کتاب ۷، بند ۳۲ | 7.32 | About death: whether it is a dispersion, |
| 64 | کتاب ۷، بند ۳۶ | 7.36 | From Antisthenes: It is royal to do |
| 65 | کتاب ۷، بند ۵۶ | 7.57 | Consider thyself to be dead, and to |
| 66 | کتاب ۷، بند ۶۵ | 7.66 | Take care not to feel towards the |
| 67 | کتاب ۷، بند ۷۱ | 7.72 | It is a ridiculous thing for a |
| 68 | کتاب ۷، بند ۷۳ | 7.74 | When thou hast done a good act |
| 69 | کتاب ۷، بند ۷۴ | 7.75 | No man is tired of receiving what |
| 70 | کتاب ۸، بند ۸ | 8.8 | Thou hast not leisure to read. But |
| 71 | کتاب ۸، بند ۱۵ | 8.15 | Remember that as it is a shame |
| 72 | کتاب ۸، بند ۱۶ | 8.16 | Remember that to change thy opinion and |
| 73 | کتاب ۸، بند ۱۹ | 8.19 | Everything exists for some end, - a |
| 74 | کتاب ۸، بند ۲۲ | 8.23 | Attend to the matter which is before |
| 75 | کتاب ۸، بند ۳۰ | 8.32 | Speak both in the senate and to |
| 76 | کتاب ۸، بند ۳۳ | 8.35 | Receive without arrogance; and be ready to |
| 77 | کتاب ۸، بند ۴۳ | 8.45 | Different things delight different people; but it |
| 78 | کتاب ۸، بند ۵۳ | 8.56 | Dost thou wish to be praised by |
| 79 | کتاب ۸، بند ۶۱ | 8.64 | Enter into every man's ruling faculty; and |
| 80 | کتاب ۹، بند ۷ | 9.7 | Wipe out imagination; check desire: extinguish appetite: |
| 81 | کتاب ۹، بند ۱۲ | 9.12 | Labor not as one who is wretched, |
| 82 | کتاب ۹، بند ۱۳ | 9.13 | To-day I have got out of all |
| 83 | کتاب ۹، بند ۱۹ | 9.19 | All things are changing: and thou thyself |
| 84 | کتاب ۹، بند ۲۰ | 9.20 | It is thy duty to leave another |
| 85 | کتاب ۱۰، بند ۴ | 10.5 | If a man is mistaken, instruct him |
| 86 | کتاب ۱۰، بند ۱۴ | 10.16 | To her who gives and takes back |
| 87 | کتاب ۱۰، بند ۳۷ | 10.42 | Accustom thyself as much as possible on |
| 88 | کتاب ۱۱، بند ۴ | 11.4 | Have I done something for the general |
| 89 | کتاب ۱۱، بند ۵ | 11.5 | What is thy art? To be good. |
| 90 | کتاب ۱۱، بند ۷ | 11.15 | How plain does it appear that there |
| 91 | کتاب ۱۱، بند ۲۷ | 11.45 | The Pythagoreans bid us in the morning |
| 92 | کتاب ۱۱، بند ۲۹ | 11.47 | Neither in writing nor in reading wilt |
| 93 | کتاب ۱۱، بند ۳۵ | 11.52 | The unripe grape, the ripe bunch, the |
| 94 | کتاب ۱۲، بند ۶ | 12.9 | Practise thyself even in the things which |
| 95 | کتاب ۱۲، بند ۱۳ | 12.16 | How ridiculous and what a stranger he |
| 96 | کتاب ۱۲، بند ۱۵ | 12.18 | Does the light of the lamp shine |
| 97 | کتاب ۱۲، بند ۲۰ | 12.23 | First, do nothing inconsiderately, nor without a |
| 98 | کتاب ۱۲، بند ۲۲ | 12.25 | Consider that everything is opinion, and opinion |
| 99 | کتاب ۱۲، بند ۳۳ | 12.36 | How does the ruling faculty make use |
| 100 | کتاب ۱۲، بند ۲۵ | 12.28 | Cast away opinion: thou art saved. Who |
| 101 | کتاب ۱، بند ۱ | 1.1 | From my grandfather Verus I learned good |
| 102 | کتاب ۱، بند ۲ | 1.2 | From the reputation and remembrance of my |
| 103 | کتاب ۱، بند ۳ | 1.3 | From my mother, piety and beneficence, and |
| 104 | کتاب ۱، بند ۴ | 1.4 | From my great-grandfather, not to have frequented |
| 105 | کتاب ۱، بند ۱۱ | 1.11 | From Fronto I learned to observe what |
| 106 | کتاب ۱، بند ۱۲ | 1.12 | From Alexander the Platonic, not frequently nor |
| 107 | کتاب ۱، بند ۱۳ | 1.13 | From Catulus, not to be indifferent when |
| 108 | کتاب ۴، بند ۹ | 4.10 | The nature of that which is universally |
| 109 | کتاب ۴، بند ۱۱ | 4.12 | Do not have such an opinion of |
| 110 | کتاب ۴، بند ۲۲ | 4.24 | Do not be whirled about, but in |
| 111 | کتاب ۴، بند ۲۵ | 4.27 | Try how the life of the good |
| 112 | کتاب ۴، بند ۲۷ | 4.29 | Either it is a well-arranged universe or |
| 113 | کتاب ۴، بند ۳۱ | 4.33 | Love the art, poor as it may |
| 114 | کتاب ۴، بند ۳۴ | 4.36 | Willingly give thyself up to Clotho, one |
| 115 | کتاب ۴، بند ۳۷ | 4.39 | Thou wilt soon die, and thou art |
| 116 | کتاب ۴، بند ۳۸ | 4.40 | Examine men’s ruling principles, even those of |
| 117 | کتاب ۴، بند ۵۱ | 4.54 | Always run to the short way; and |
| 118 | کتاب ۵، بند ۷ | 5.7 | A prayer of the Athenians: Rain, rain, |
| 119 | کتاب ۵، بند ۱۹ | 5.19 | Things themselves touch not the soul, not |
| 120 | کتاب ۵، بند ۲۲ | 5.22 | That which does no harm to the |
| 121 | کتاب ۵، بند ۲۴ | 5.24 | Think of the universal substance, of which |
| 122 | کتاب ۵، بند ۳۲ | 5.34 | Why do unskilled and ignorant souls disturb |
| 123 | کتاب ۵، بند ۳۵ | 5.39 | If this is neither my own badness, |
| 124 | کتاب ۶، بند ۱ | 6.1 | The substance of the universe is obedient |
| 125 | کتاب ۶، بند ۴ | 6.4 | All existing things soon change, and they |
| 126 | کتاب ۶، بند ۵ | 6.5 | The reason which governs knows what its |
| 127 | کتاب ۶، بند ۷ | 6.7 | Take pleasure in one thing and rest |
| 128 | کتاب ۶، بند ۸ | 6.8 | The ruling principle is that which rouses |
| 129 | کتاب ۶، بند ۱۷ | 6.17 | Above, below, all around are the movements |
| 130 | کتاب ۶، بند ۲۸ | 6.28 | Death is a cessation of the impressions |
| 131 | کتاب ۶، بند ۳۱ | 6.31 | Return to thy sober senses and call |
| 132 | کتاب ۶، بند ۳۷ | 6.37 | He who has seen present things has |
| 133 | کتاب ۶، بند ۴۳ | 6.43 | Does the sun undertake to do the |
| 134 | کتاب ۶، بند ۴۶ | 6.45 | As it happens to thee in the |
| 135 | کتاب ۶، بند ۵۱ | 6.50 | He who loves fame considers another man’s |
| 136 | کتاب ۷، بند ۴ | 7.4 | In discourse thou must attend to what |
| 137 | کتاب ۷، بند ۱۱ | 7.11 | To the rational animal the same act |
| 138 | کتاب ۷، بند ۱۴ | 7.14 | Let there fall externally what will on |
| 139 | کتاب ۷، بند ۱۷ | 7.17 | Eudæmonia [happiness] is a good daemon, or |
| 140 | کتاب ۷، بند ۲۱ | 7.21 | Near is thy forgetfulness of all things; |
| 141 | کتاب ۷، بند ۲۵ | 7.25 | Nature which governs the whole will soon |
| 142 | کتاب ۷، بند ۲۸ | 7.28 | Retire into thyself. The rational principle which |
| 143 | کتاب ۷، بند ۳۰ | 7.30 | Direct thy attention to what is said. |
| 144 | کتاب ۷، بند ۳۱ | 7.31 | Adorn thyself with simplicity and modesty and |
| 145 | کتاب ۷، بند ۳۵ | 7.35 | From Plato: The man who has an |
| 146 | کتاب ۷، بند ۵۲ | 7.52 | Another may be more expert in casting |
| 147 | کتاب ۷، بند ۵۳ | 7.53 | Where any work can be done conformably |
| 148 | کتاب ۷، بند ۵۴ | 7.54 | Everywhere and at all times it is |
| 149 | کتاب ۷، بند ۵۷ | 7.58 | Love that only which happens to thee |
| 150 | کتاب ۷، بند ۶۲ | 7.63 | Constantly observe who those are whose approbation |
| 151 | کتاب ۷، بند ۶۳ | 7.64 | Every soul, the philosopher says, is involuntarily |
| 152 | کتاب ۸، بند ۲ | 8.2 | On the occasion of every act ask |
| 153 | کتاب ۸، بند ۴ | 8.4 | Consider that men will do the same |
| 154 | کتاب ۸، بند ۹ | 8.9 | Let no man any longer hear thee |
| 155 | کتاب ۸، بند ۱۰ | 8.10 | Repentance is a kind of self-reproof for |
| 156 | کتاب ۸، بند ۱۱ | 8.11 | This thing, what is it in itself, |
| 157 | کتاب ۸، بند ۱۳ | 8.13 | Constantly and, if it be possible, on |
| 158 | کتاب ۸، بند ۱۸ | 8.18 | That which has died falls not out |
| 159 | کتاب ۸، بند ۲۳ | 8.25 | Am I doing anything? I do it |
| 160 | کتاب ۸، بند ۲۷ | 8.29 | There are three relations between thee and |
| 161 | کتاب ۸، بند ۲۹ | 8.31 | Wipe out thy imaginations by often saying |
| 162 | کتاب ۸، بند ۳۹ | 8.41 | In the constitution of the rational animal |
| 163 | کتاب ۸، بند ۴۲ | 8.44 | It is not fit that I should |
| 164 | کتاب ۸، بند ۵۵ | 8.58 | Generally, wickedness does no harm at all |
| 165 | کتاب ۹، بند ۶ | 9.6 | Thy present opinion founded on understanding, and |
| 166 | کتاب ۹، بند ۱۴ | 9.14 | All things are the same, familiar in |
| 167 | کتاب ۹، بند ۱۵ | 9.15 | Things stand outside of us, themselves by |
| 168 | کتاب ۹، بند ۱۶ | 9.16 | Not in passivity, but in activity lie |
| 169 | کتاب ۹، بند ۱۷ | 9.17 | For the stone which has been thrown |
| 170 | کتاب ۹، بند ۱۸ | 9.18 | Penetrate inwards into men’s leading principles, and |
| 171 | کتاب ۹، بند ۲۶ | 9.26 | Thou hast endured infinite troubles through not |
| 172 | کتاب ۹، بند ۳۱ | 9.32 | Let there be freedom from perturbations with |
| 173 | کتاب ۹، بند ۳۳ | 9.34 | All that thou seest will quickly perish, |
| 174 | کتاب ۹، بند ۳۴ | 9.35 | What are these men’s leading principles, and |
| 175 | کتاب ۹، بند ۳۸ | 9.39 | If any man has done wrong, the |
| 176 | کتاب ۱۰، بند ۲ | 10.2 | Observe what thy nature requires, so far |
| 177 | کتاب ۱۰، بند ۵ | 10.6 | Whatever may happen to thee, it was |
| 178 | کتاب ۱۰، بند ۱۷ | 10.19 | Constantly contemplate the whole of time and |
| 179 | کتاب ۱۰، بند ۱۸ | 10.20 | Look at everything that exists, and observe |
| 180 | کتاب ۱۰، بند ۲۰ | 10.22 | That is for the good of each |
| 181 | کتاب ۱۰، بند ۲۲ | 10.24 | Either thou livest here and hast already |
| 182 | کتاب ۱۰، بند ۲۴ | 10.26 | What is my ruling faculty now to |
| 183 | کتاب ۱۰، بند ۲۸ | 10.30 | Imagine every man who is grieved at |
| 184 | کتاب ۱۰، بند ۲۹ | 10.32 | Severally on the occasion of everything that |
| 185 | کتاب ۱۱، بند ۱۱ | 11.19 | If the things do not come to |
| 186 | کتاب ۱۱، بند ۱۴ | 11.22 | Men despise one another and flatter one |
| 187 | کتاب ۱۱، بند ۱۷ | 11.25 | Consider whence each thing is come, and |
| 188 | کتاب ۱۱، بند ۱۸ | 11.31 | Sixth, consider when thou art much vexed |
| 189 | کتاب ۱۱، بند ۱۸ | 11.33 | Eighth, consider how much more pain is |
| 190 | کتاب ۱۱، بند ۲۵ | 11.43 | Socrates excused himself to Perdiccas for not |
| 191 | کتاب ۱۱، بند ۲۶ | 11.44 | In the writings of the Ephesians there |
| 192 | کتاب ۱۱، بند ۳۳ | 11.50 | To look for the fig in winter |
| 193 | کتاب ۱۲، بند ۳ | 12.5 | and if thou shalt strive to live |
| 194 | کتاب ۱۲، بند ۷ | 12.10 | Consider in what condition both in body |
| 195 | کتاب ۱۲، بند ۸ | 12.11 | Contemplate the formative principles [forms] of things |
| 196 | کتاب ۱۲، بند ۹ | 12.12 | In the application of thy principles thou |
| 197 | کتاب ۱۲، بند ۱۱ | 12.14 | What a power man has to do |
| 198 | کتاب ۱۲، بند ۱۸ | 12.21 | In everything always observe what the thing |
| 199 | کتاب ۱۲، بند ۲۱ | 12.24 | Consider that before long thou wilt be |
| 200 | کتاب ۱۲، بند ۳۴ | 12.37 | This reflection is most adapted to move |
