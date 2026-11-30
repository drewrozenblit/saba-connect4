const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;

const C4_ROWS = 6;
const C4_COLS = 7;
const DAB_DOTS = 5; // 5x5 dots = 4x4 boxes (16 boxes total)

const MEMORY_PAIRS = [
  { id: 'lion', icon: '🦁', label: 'Lion' },
  { id: 'rocket', icon: '🚀', label: 'Rocket' },
  { id: 'dino', icon: '🦖', label: 'Dino' },
  { id: 'pizza', icon: '🍕', label: 'Pizza' },
  { id: 'star', icon: '🌟', label: 'Star' },
  { id: 'whale', icon: '🐳', label: 'Whale' },
  { id: 'train', icon: '🚂', label: 'Train' },
  { id: 'icecream', icon: '🍦', label: 'Ice Cream' }
];

const HANGMAN_WORDS_EN = [
  { word: 'ELEPHANT', emoji: '🐘', hint: 'A huge gray animal with a trunk' },
  { word: 'DINOSAUR', emoji: '🦖', hint: 'A giant reptile from long ago' },
  { word: 'ASTRONAUT', emoji: '🧑‍🚀', hint: 'Someone who flies to space' },
  { word: 'PINEAPPLE', emoji: '🍍', hint: 'A spiky yellow tropical fruit' },
  { word: 'RAINBOW', emoji: '🌈', hint: 'Colorful arc in the sky after rain' },
  { word: 'SUBMARINE', emoji: '🚢', hint: 'A boat that travels underwater' },
  { word: 'BUTTERFLY', emoji: '🦋', hint: 'Colorful insect that used to be a caterpillar' },
  { word: 'CHOCOLATE', emoji: '🍫', hint: 'A sweet brown treat' },
  { word: 'KANGAROO', emoji: '🦘', hint: 'An animal from Australia that hops' },
  { word: 'VOLCANO', emoji: '🌋', hint: 'A mountain with hot lava' },
  { word: 'PENGUIN', emoji: '🐧', hint: 'A black-and-white bird that loves ice' },
  { word: 'TREASURE', emoji: '💎', hint: 'Gold and jewels hidden in a chest' },
  { word: 'HELICOPTER', emoji: '🚁', hint: 'A flying machine with spinning blades on top' },
  { word: 'WATERMELON', emoji: '🍉', hint: 'Big green fruit that is red and juicy inside' },
  { word: 'DOLPHIN', emoji: '🐬', hint: 'A smart ocean animal that jumps in waves' },
  { word: 'SPACESHIP', emoji: '🚀', hint: 'A rocket that blasts off to the moon' },
  { word: 'PANCAKES', emoji: '🥞', hint: 'Yummy round breakfast cakes with syrup' },
  { word: 'GIRAFFE', emoji: '🦒', hint: 'Tall animal with a super long neck' }
];

const HANGMAN_WORDS_HE = [
  { word: 'פיל', emoji: '🐘', hint: 'חיה אפורה ענקית עם חדק ארוך' },
  { word: 'דינוזאור', emoji: '🦖', hint: 'זוחל ענק שחי פעם מזמן' },
  { word: 'אבטיח', emoji: '🍉', hint: 'פרי קיץ גדול, ירוק מבחוץ ואדום מבפנים' },
  { word: 'קשת', emoji: '🌈', hint: 'מופיעה בשמיים בצבעים אחרי הגשם' },
  { word: 'פרפר', emoji: '🦋', hint: 'חרק צבעוני שפעם היה זחל' },
  { word: 'שוקולד', emoji: '🍫', hint: 'ממתק חום ומתוק' },
  { word: 'פינגווין', emoji: '🐧', hint: 'ציפור בשחור-לבן שאוהבת קרח' },
  { word: 'דולפין', emoji: '🐬', hint: 'חיה חכמה בים שקופצת בגלים' },
  { word: 'חללית', emoji: '🚀', hint: 'טסה לחלל ולירח' },
  { word: 'גלידה', emoji: '🍦', hint: 'קינוח קר ומתוק בגביע' },
  { word: 'רכבת', emoji: '🚂', hint: 'נוסעת על פסים עם קרונות' },
  { word: 'אריה', emoji: '🦁', hint: 'מלך החיות עם רעמה' },
  { word: 'תפוח', emoji: '🍎', hint: 'פרי אדום או ירוק ומתוק' },
  { word: 'כלב', emoji: '🐶', hint: 'חברו הטוב ביותר של האדם' },
  { word: 'חתול', emoji: '🐱', hint: 'חיה שאומרת מיאו' },
  { word: 'שמש', emoji: '☀️', hint: 'מאירה ומחממת אותנו ביום' },
  { word: 'ירח', emoji: '🌙', hint: 'מאיר בשמיים בלילה' },
  { word: 'אופניים', emoji: '🚲', hint: 'רוכבים עליהם עם שני גלגלים' },
  { word: 'עץ', emoji: '🌳', hint: 'גזע ועלים ירוקים' },
  { word: 'דג', emoji: '🐟', hint: 'שוחה במים עם סנפירים' },
  { word: 'כדור', emoji: '⚽', hint: 'משחקים איתו ברגל או בכדורסל' },
  { word: 'מטוס', emoji: '✈️', hint: 'טס גבוה בשמיים עם כנפיים' },
  { word: 'אונייה', emoji: '🚢', hint: 'כלי שיט גדול ששט בים' },
  { word: 'כוכב', emoji: '⭐', hint: 'מנצנץ בשמיים בלילה' },
  { word: 'לב', emoji: '❤️', hint: 'סימן של אהבה' },
  { word: 'פרח', emoji: '🌸', hint: 'צומח בגינה עם עלי כותרת' },
  { word: 'ציפור', emoji: '🐦', hint: 'עפה בשמיים ושרה בבוקר' },
  { word: 'דבורה', emoji: '🐝', hint: 'מכינה דבש ומזמזמת' },
  { word: 'צפרדע', emoji: '🐸', hint: 'קופצת ליד המים ואומרת קווה-קווה' },
  { word: 'קוף', emoji: '🐒', hint: 'אוהב בננות ומטפס על עצים' },
  { word: 'ארנב', emoji: '🐇', hint: 'קופץ מהר ואוהב גזר' },
  { word: 'עכבר', emoji: '🐭', hint: 'קטן ומהיר, אוהב גבינה' },
  { word: 'תרנגול', emoji: '🐓', hint: 'קורא קוקוריקו בבוקר' },
  { word: 'פרה', emoji: '🐄', hint: 'נותנת חלב ואומרת מו' },
  { word: 'כבשה', emoji: '🐑', hint: 'בעלת צמר רך ואומרת מה' },
  { word: 'ברווז', emoji: '🦆', hint: 'שוחה בבריכה ואומר גע-גע' },
  { word: 'ינשוף', emoji: '🦉', hint: 'ציפור שערה בלילה' },
  { word: 'נחש', emoji: '🐍', hint: 'זוחל ארוך בלי רגליים' },
  { word: 'צב', emoji: '🐢', hint: 'הולך לאט עם שריון על הגב' },
  { word: 'לוויתן', emoji: '🐋', hint: 'החיה הכי גדולה באוקיינוס' },
  { word: 'סרטן', emoji: '🦀', hint: 'הולך הצידה בחוף הים עם צבתות' },
  { word: 'בננה', emoji: '🍌', hint: 'פרי צהוב ומאורך שקופים אוהבים' },
  { word: 'תפוז', emoji: '🍊', hint: 'פרי הדר כתום ועסיסי' },
  { word: 'אגס', emoji: '🍐', hint: 'פרי מתוק שרחב יותר למטה' },
  { word: 'ענבים', emoji: '🍇', hint: 'אשכול פירות קטנים ומתוקים' },
  { word: 'תות', emoji: '🍓', hint: 'פרי אדום ומתוק עם נקודות' },
  { word: 'עוגה', emoji: '🎂', hint: 'אוכלים בימי הולדת עם נרות' },
  { word: 'פיצה', emoji: '🍕', hint: 'מאפה עגול עם גבינה ורוטב עגבניות' },
  { word: 'מכונית', emoji: '🚗', hint: 'נוסעת על הכביש עם ארבעה גלגלים' },
  { word: 'אוטובוס', emoji: '🚌', hint: 'כלי רכב גדול שמסיע הרבה נוסעים' },
  { word: 'משאית', emoji: '🚚', hint: 'רכב גדול שמוביל מטענים' },
  { word: 'סירה', emoji: '⛵', hint: 'שט על המים באגם או בים' },
  { word: 'בית', emoji: '🏠', hint: 'מקום לגור בו עם קירות וגג' },
  { word: 'ספר', emoji: '📚', hint: 'יש בו דפים, מילים וסיפורים' },
  { word: 'עיפרון', emoji: '✏️', hint: 'כותבים ומציירים איתו על נייר' },
  { word: 'מפתח', emoji: '🔑', hint: 'פותח דלתות ומנעולים' },
  { word: 'שעון', emoji: '⏰', hint: 'מראה לנו מה השעה' },
  { word: 'מטרית', emoji: '☔', hint: 'מגינה עלינו מפני הגשם' },
  { word: 'כובע', emoji: '🧢', hint: 'חובשים על הראש מפני השמש' },
  { word: 'נעל', emoji: '👟', hint: 'נועלים על הרגל לפני שיוצאים' },
  { word: 'גמל', emoji: '🐪', hint: 'חי במדבר עם דבשת' },
  { word: 'סוס', emoji: '🐴', hint: 'דוהר מהר בשדה' },
  { word: 'דבש', emoji: '🍯', hint: 'מתוק ומכינות אותו דבורים' },
  { word: 'לחם', emoji: '🍞', hint: 'אופים אותו בתנור' },
  { word: 'מים', emoji: '💧', hint: 'שותים אותם כשצמאים' },
  { word: 'זברה', emoji: '🦓', hint: 'חיה עם פסים שחורים ולבנים' },
  { word: 'גירפה', emoji: '🦒', hint: 'חיה גבוהה מאוד עם צוואר ארוך' },
  { word: 'קנגורו', emoji: '🦘', hint: 'חיה שקופצת בניתורים גדולים' },
  { word: 'דוב', emoji: '🐻', hint: 'חיה גדולה ופרוותית' },
  { word: 'שועל', emoji: '🦊', hint: 'חיה ערמומית עם זנב עבה' },
  { word: 'זאב', emoji: '🐺', hint: 'מיילל בלילה ביער' },
  { word: 'נמר', emoji: '🐆', hint: 'חתול גדול ומהיר עם חברבורות' },
  { word: 'חזיר', emoji: '🐷', hint: 'חיה ורודה שאומרת אוינק' },
  { word: 'תרנגולת', emoji: '🐔', hint: 'מטילה ביצים בלול' },
  { word: 'אפרוח', emoji: '🐥', hint: 'גוזל צהוב ורך' },
  { word: 'טווס', emoji: '🦚', hint: 'ציפור עם זנב נוצות צבעוני' },
  { word: 'תוכי', emoji: '🦜', hint: 'ציפור צבעונית שיודעת לחקות קולות' },
  { word: 'ברבור', emoji: '🦢', hint: 'ציפור לבנה ואלגנטית באגם' },
  { word: 'יונה', emoji: '🕊️', hint: 'ציפור לבנה שמסמלת שלום' },
  { word: 'נשר', emoji: '🦅', hint: 'עוף דורס גדול שעף גבוה' },
  { word: 'עטלף', emoji: '🦇', hint: 'יונק מעופף שפעיל בלילה' },
  { word: 'קיפוד', emoji: '🦔', hint: 'חיה קטנה מכוסה קוצים' },
  { word: 'סנאי', emoji: '🐿️', hint: 'אוהב אגוזים ומטפס על עצים' },
  { word: 'חילזון', emoji: '🐌', hint: 'הולך לאט מאוד עם בית על הגב' },
  { word: 'נמלה', emoji: '🐜', hint: 'חרק קטן וחרוץ שעובד בקבוצה' },
  { word: 'חיפושית', emoji: '🐞', hint: 'חיפושית אדומה עם נקודות שחורות' },
  { word: 'עכביש', emoji: '🕷️', hint: 'טווה קורים עם שמונה רגליים' },
  { word: 'תמנון', emoji: '🐙', hint: 'חיה ימית עם שמונה זרועות' },
  { word: 'כריש', emoji: '🦈', hint: 'דג טורף גדול באוקיינוס' },
  { word: 'מדוזה', emoji: '🪼', hint: 'חיה שקופה ורכה שצפה במים' },
  { word: 'צדף', emoji: '🐚', hint: 'נמצא בחוף הים' },
  { word: 'אבנים', emoji: '🪨', hint: 'נמצאות על הקרקע או בשביל' },
  { word: 'הר', emoji: '⛰️', hint: 'מקום גבוה מאוד בטבע' },
  { word: 'חוף', emoji: '🏖️', hint: 'חול, שמש וים' },
  { word: 'אי', emoji: '🏝️', hint: 'פיסת יבשה מוקפת מים מכל הצדדים' },
  { word: 'מדבר', emoji: '🏜️', hint: 'מקום חם ויבש עם חול' },
  { word: 'יער', emoji: '🌲', hint: 'מקום עם המון עצים' },
  { word: 'נהר', emoji: '🏞️', hint: 'מים שזורמים במסלול ארוך' },
  { word: 'אגם', emoji: '🌊', hint: 'מקור מים מתוקים מוקף יבשה' },
  { word: 'שלג', emoji: '❄️', hint: 'קר ולבן, יורד בחורף' },
  { word: 'ברק', emoji: '⚡', hint: 'הבזק אור בשמיים בסערה' },
  { word: 'ענן', emoji: '☁️', hint: 'לבן או אפור בשמיים' },
  { word: 'רוח', emoji: '💨', hint: 'מניעה את העלים והעצים' },
  { word: 'אש', emoji: '🔥', hint: 'חמה ומאירה' },
  { word: 'לימון', emoji: '🍋', hint: 'פרי הדר צהוב וחמוץ' },
  { word: 'אפרסק', emoji: '🍑', hint: 'פרי קיץ רך ומתוק' },
  { word: 'דובדבן', emoji: '🍒', hint: 'פרי קטן ואדום עם גלעין' },
  { word: 'מנגו', emoji: '🥭', hint: 'פרי טרופי מתוק וריחני' },
  { word: 'אננס', emoji: '🍍', hint: 'פרי צהוב עם כתר עלים למעלה' },
  { word: 'קוקוס', emoji: '🥥', hint: 'פרי קשה מבחוץ עם מים בפנים' },
  { word: 'גזר', emoji: '🥕', hint: 'ירק כתום שארנבים אוהבים' },
  { word: 'מלפפון', emoji: '🥒', hint: 'ירק ירוק ורענן לסלט' },
  { word: 'עגבנייה', emoji: '🍅', hint: 'ירק אדום ועגול' },
  { word: 'בצל', emoji: '🧅', hint: 'ירק עם שכבות שחותכים למטבח' },
  { word: 'תירס', emoji: '🌽', hint: 'קלח צהוב מלא גרעינים' },
  { word: 'פטרייה', emoji: '🍄', hint: 'צומחת ביער אחרי הגשם' },
  { word: 'אגוז', emoji: '🥜', hint: 'פרי יבש וקשה בקליפה' },
  { word: 'דבשון', emoji: '🍯', hint: 'צנצנת מתוקה של דבש' },
  { word: 'חלב', emoji: '🥛', hint: 'משקה לבן ובריא' },
  { word: 'מיץ', emoji: '🧃', hint: 'משקה מתוק מפירות' },
  { word: 'קפה', emoji: '☕', hint: 'משקה חם שמבוגרים שותים בבוקר' },
  { word: 'תה', emoji: '🍵', hint: 'משקה חם עם עלים או נענע' },
  { word: 'מרק', emoji: '🍲', hint: 'אוכל חם בקערה, נהדר בחורף' },
  { word: 'סלט', emoji: '🥗', hint: 'ירקות חתוכים בקערה' },
  { word: 'אורז', emoji: '🍚', hint: 'גרגרים לבנים שמבשלים לארוחה' },
  { word: 'פסטה', emoji: '🍝', hint: 'מאכל איטלקי טעים' },
  { word: 'ביצה', emoji: '🥚', hint: 'יש לה קליפה ואוכלים אותה לארוחת בוקר' },
  { word: 'גבינה', emoji: '🧀', hint: 'מוצר חלב טעים' },
  { word: 'עוף', emoji: '🍗', hint: 'מאכל חם לארוחת צהריים' },
  { word: 'דגים', emoji: '🐟', hint: 'מאכל מהים' },
  { word: 'סוכרייה', emoji: '🍬', hint: 'ממתק קטן ומתוק' },
  { word: 'עוגיות', emoji: '🍪', hint: 'מאפים קטנים ומתוקים' },
  { word: 'פופקורן', emoji: '🍿', hint: 'חטיף תירס תפוח לסרט' },
  { word: 'אופנוע', emoji: '🏍️', hint: 'כלי רכב מהיר על שני גלגלים' },
  { word: 'קורקינט', emoji: '🛴', hint: 'נוסעים עליו בעמידה ודוחפים ברגל' },
  { word: 'מסוק', emoji: '🚁', hint: 'כלי טיס עם להבים שמסתובבים למעלה' },
  { word: 'רקטה', emoji: '🚀', hint: 'טסה מהר מאוד לחלל' },
  { word: 'טרקטור', emoji: '🚜', hint: 'רכב כבד שעובד בשדות' },
  { word: 'אמבולנס', emoji: '🚑', hint: 'רכב הצלה עם סירנה' },
  { word: 'כבאי', emoji: '🚒', hint: 'משאית אדומה שמכבה שריפות' },
  { word: 'משטרה', emoji: '🚓', hint: 'רכב של שוטרים' },
  { word: 'מונית', emoji: '🚕', hint: 'מכונית שמסיעה נוסעים בתשלום' },
  { word: 'גשר', emoji: '🌉', hint: 'עובר מעל כביש, נחל או תהום' },
  { word: 'דרך', emoji: '🛣️', hint: 'מסלול שמוביל ממקום למקום' },
  { word: 'תחנה', emoji: '🚉', hint: 'מקום שבו עוצרים אוטובוס או רכבת' },
  { word: 'נמל', emoji: '⚓', hint: 'מקום שבו עוגנות אוניות וסירות' },
  { word: 'עיר', emoji: '🏙️', hint: 'מקום גדול עם בניינים ורחובות' },
  { word: 'כפר', emoji: '🏡', hint: 'יישוב קטן ושקט' },
  { word: 'חדר', emoji: '🚪', hint: 'חלק בתוך הבית' },
  { word: 'דלת', emoji: '🚪', hint: 'פותחים וסוגרים כדי להיכנס או לצאת' },
  { word: 'חלון', emoji: '🪟', hint: 'זכוכית בקיר שמכניסה אור ונוף' },
  { word: 'מיטה', emoji: '🛏️', hint: 'ישנים עליה בלילה' },
  { word: 'כיסא', emoji: '🪑', hint: 'יושבים עליו' },
  { word: 'שולחן', emoji: '🪑', hint: 'אוכלים או עובדים עליו' },
  { word: 'מנורה', emoji: '💡', hint: 'נותנת אור בחדר' },
  { word: 'טלוויזיה', emoji: '📺', hint: 'צופים בה בתוכניות ובסרטים' },
  { word: 'מחשב', emoji: '💻', hint: 'מכשיר שעובדים ומשחקים בו' },
  { word: 'טלפון', emoji: '📱', hint: 'מתקשרים ושולחים הודעות' },
  { word: 'מצלמה', emoji: '📷', hint: 'מצלמים בה תמונות' },
  { word: 'גיטרה', emoji: '🎸', hint: 'כלי נגינה עם מיתרים' },
  { word: 'פסנתר', emoji: '🎹', hint: 'כלי נגינה עם קלידים שחורים ולבנים' },
  { word: 'תוף', emoji: '🥁', hint: 'כלי נגינה שמכים עליו במקלות' },
  { word: 'חצוצרה', emoji: '🎺', hint: 'כלי נשיפה מתכתי' },
  { word: 'כינור', emoji: '🎻', hint: 'כלי נגינה עם קשת ומיתרים' },
  { word: 'שיר', emoji: '🎵', hint: 'מנגינה ששרים' },
  { word: 'ריקוד', emoji: '💃', hint: 'זזים לפי הקצב והמוזיקה' },
  { word: 'ציור', emoji: '🎨', hint: 'תמונה שמציירים בצבעים' },
  { word: 'מכחול', emoji: '🖌️', hint: 'צובעים איתו על בד או נייר' },
  { word: 'מספריים', emoji: '✂️', hint: 'גוזרים איתם נייר' },
  { word: 'דבק', emoji: '🧴', hint: 'מדביקים איתו חלקים יחד' },
  { word: 'מחברת', emoji: '📓', hint: 'כותבים בה שיעורים ורעיונות' },
  { word: 'עט', emoji: '🖊️', hint: 'כותבים איתו בדיו' },
  { word: 'תיק', emoji: '🎒', hint: 'לוקחים לבית הספר או לטיול' },
  { word: 'מזוודה', emoji: '🧳', hint: 'אורזים בה בגדים לנסיעה' },
  { word: 'כרטיס', emoji: '🎟️', hint: 'נכנסים איתו להצגה, סרט או נסיעה' },
  { word: 'מטבע', emoji: '🪙', hint: 'כסף עגול ממתכת' },
  { word: 'שטר', emoji: '💵', hint: 'כסף מנייר' },
  { word: 'אוצר', emoji: '💎', hint: 'דברים יקרים וחשובים שמוצאים' },
  { word: 'כתר', emoji: '👑', hint: 'חובשים על הראש למלך או מלכה' },
  { word: 'יהלום', emoji: '💎', hint: 'אבן יקרה ונוצצת' },
  { word: 'טבעת', emoji: '💍', hint: 'עונדים על האצבע' },
  { word: 'מתנה', emoji: '🎁', hint: 'עטופה יפה ונותנים באהבה' },
  { word: 'בלון', emoji: '🎈', hint: 'ממלאים באוויר או בהליום למסיבה' },
  { word: 'מסיבה', emoji: '🎉', hint: 'חוגגים בה עם חברים ומשפחה' },
  { word: 'חג', emoji: '🎊', hint: 'יום מיוחד עם מנהגים ושמחה' },
  { word: 'שבת', emoji: '🕯️', hint: 'יום מנוחה ומפגש משפחתי' },
  { word: 'משפחה', emoji: '👨‍👩‍👧‍👦', hint: 'הורים, סבים, ילדים ואחים' },
  { word: 'סבא', emoji: '👴', hint: 'אבא של אבא או אמא' },
  { word: 'סבתא', emoji: '👵', hint: 'אמא של אבא או אמא' },
  { word: 'ילד', emoji: '🧒', hint: 'צעיר שגדל ולומד' },
  { word: 'ילדה', emoji: '👧', hint: 'צעירה שגדלה ולומדת' },
  { word: 'חבר', emoji: '🤝', hint: 'מישהו שאוהבים לשחק ולבלות איתו' },
  { word: 'רופא', emoji: '🩺', hint: 'עוזר לנו כשאנחנו חולים' },
  { word: 'אחות', emoji: '👩‍⚕️', hint: 'מטפלת ומסייעת במרפאה או בבית חולים' },
  { word: 'מורה', emoji: '👩‍🏫', hint: 'מלמד ומסביר דברים חדשים' },
  { word: 'טבח', emoji: '👨‍🍳', hint: 'מבשל אוכל טעים' },
  { word: 'שוטר', emoji: '👮', hint: 'שומר על הסדר והביטחון' },
  { word: 'אסטרונאוט', emoji: '🧑‍🚀', hint: 'טס לחלל' },
  { word: 'קוסם', emoji: '🎩', hint: 'עושה קסמים מפתיעים' },
  { word: 'ליצן', emoji: '🤡', hint: 'מצחיק ילדים עם אף אדום' },
  { word: 'חלום', emoji: '💭', hint: 'רואים אותו בזמן שישנים' },
  { word: 'שמחה', emoji: '😄', hint: 'הרגשה טובה ומאושרת' },
  { word: 'צחוק', emoji: '😂', hint: 'קול שמשמיעים כשמשהו מצחיק' },
  { word: 'חיבוק', emoji: '🤗', hint: 'נותנים כשאוהבים או מתגעגעים' },
  { word: 'נשיקה', emoji: '😘', hint: 'סימן של חיבה ואהבה' },
  { word: 'בוקר', emoji: '🌅', hint: 'תחילת היום כשהשמש עולה' },
  { word: 'צהריים', emoji: '🌞', hint: 'אמצע היום' },
  { word: 'ערב', emoji: '🌇', hint: 'כשהשמש שוקעת והיום נגמר' },
  { word: 'לילה', emoji: '🌃', hint: 'זמן השינה והכוכבים' },
  { word: 'קיץ', emoji: '☀️', hint: 'העונה הכי חמה בשנה' },
  { word: 'חורף', emoji: '🌧️', hint: 'העונה שבה יורד גשם וקר' },
  { word: 'אביב', emoji: '🌷', hint: 'העונה שבה פורחים פרחים' },
  { word: 'סתיו', emoji: '🍂', hint: 'העונה שבה נושרים עלים' },
  { word: 'צבע', emoji: '🎨', hint: 'אדום, כחול, צהוב, ירוק ועוד' },
  { word: 'מספר', emoji: '🔢', hint: 'אחד, שתיים, שלוש, ארבע' },
  { word: 'אות', emoji: '🔤', hint: 'חלק ממילה שכותבים וקוראים' },
  { word: 'מילה', emoji: '💬', hint: 'מורכבת מאותיות ויש לה משמעות' },
  { word: 'סיפור', emoji: '📖', hint: 'מעשייה שקוראים או מספרים' },
  { word: 'חידה', emoji: '🧩', hint: 'שאלה שצריך לחשוב כדי לפתור' },
  { word: 'משחק', emoji: '🎲', hint: 'פעילות מהנה שמשחקים יחד' },
  { word: 'ניצחון', emoji: '🏆', hint: 'כשמנצחים במשחק או בתחרות' },
  { word: 'מדליה', emoji: '🥇', hint: 'עיגול זהב שמקבלים על הישג' },
  { word: 'גביע', emoji: '🏆', hint: 'פרס שנותנים למנצחים' },
  { word: 'דגל', emoji: '🏳️', hint: 'בד עם סמל או צבעים של מקום' },
  { word: 'מפה', emoji: '🗺️', hint: 'מראה דרכים, מקומות ומדינות' },
  { word: 'מצפן', emoji: '🧭', hint: 'עוזר לדעת לאן פונים' },
  { word: 'גלגל', emoji: '🛞', hint: 'עגול ומסתובב' },
  { word: 'מנוע', emoji: '⚙️', hint: 'מפעיל מכונית, מטוס או סירה' },
  { word: 'סוללה', emoji: '🔋', hint: 'נותנת חשמל למכשירים' },
  { word: 'פנס', emoji: '🔦', hint: 'מאיר בחושך' },
  { word: 'מראה', emoji: '🪞', hint: 'רואים בה את ההשתקפות שלנו' },
  { word: 'מסרק', emoji: '🪮', hint: 'מסרקים בו את השיער' },
  { word: 'מברשת', emoji: '🪥', hint: 'מצחצחים בה שיניים' },
  { word: 'סבון', emoji: '🧼', hint: 'שוטפים איתו ידיים וגוף' },
  { word: 'מגבת', emoji: '🧺', hint: 'מתנגבים בה אחרי מקלחת' },
  { word: 'סל', emoji: '🧺', hint: 'אוספים ונושאים בו דברים' },
  { word: 'קופסה', emoji: '📦', hint: 'שומרים בתוכה חפצים' },
  { word: 'בקבוק', emoji: '🍾', hint: 'שומרים בו מים או משקה' },
  { word: 'כוס', emoji: '🥛', hint: 'שותים ממנה' },
  { word: 'צלחת', emoji: '🍽️', hint: 'שמים עליה אוכל' },
  { word: 'כפית', emoji: '🥄', hint: 'אוכלים איתה מרק או יוגורט' },
  { word: 'מזלג', emoji: '🍴', hint: 'נועצים ואוכלים איתו' },
  { word: 'סכין', emoji: '🔪', hint: 'חותכים איתו אוכל' },
  { word: 'דגלון', emoji: '🚩', hint: 'דגל קטן' },
  { word: 'שער', emoji: '🥅', hint: 'מבקיעים אליו כדור במשחק' }
];

const PICTIONARY_PROMPTS_EN = [
  { word: 'CAT', emoji: '🐱', hint: 'Purrs and says meow' },
  { word: 'SUN', emoji: '☀️', hint: 'Bright and warm in the sky' },
  { word: 'HOUSE', emoji: '🏠', hint: 'A place with walls, windows, and a roof' },
  { word: 'TREE', emoji: '🌳', hint: 'Trunk, branches, and green leaves' },
  { word: 'CAR', emoji: '🚗', hint: 'Drives on roads with 4 wheels' },
  { word: 'FISH', emoji: '🐟', hint: 'Swims with fins in water' },
  { word: 'STAR', emoji: '⭐', hint: 'Shines at night with 5 points' },
  { word: 'FLOWER', emoji: '🌸', hint: 'Petals and a stem in the garden' },
  { word: 'BOAT', emoji: '⛵', hint: 'Floats and sails on water' },
  { word: 'APPLE', emoji: '🍎', hint: 'A round fruit with a leaf on top' },
  { word: 'HEART', emoji: '❤️', hint: 'Symbol of love' },
  { word: 'ICE CREAM', emoji: '🍦', hint: 'Scoop on a cone' }
];

const PICTIONARY_PROMPTS_HE = [
  { word: 'חתול', emoji: '🐱', hint: 'מגרגר ואומר מיאו' },
  { word: 'שמש', emoji: '☀️', hint: 'זורחת ומחממת בשמיים' },
  { word: 'בית', emoji: '🏠', hint: 'קירות, חלונות וגג' },
  { word: 'עץ', emoji: '🌳', hint: 'גזע ועלים ירוקים' },
  { word: 'מכונית', emoji: '🚗', hint: 'נוסעת על הכביש עם 4 גלגלים' },
  { word: 'דג', emoji: '🐟', hint: 'שוחה במים עם סנפירים' },
  { word: 'כוכב', emoji: '⭐', hint: 'מנצנץ בשמי הלילה' },
  { word: 'פרח', emoji: '🌸', hint: 'עלי כותרת וגבעול בגינה' },
  { word: 'סירה', emoji: '⛵', hint: 'שט על המים' },
  { word: 'תפוח', emoji: '🍎', hint: 'פרי עגול עם עלה למעלה' },
  { word: 'לב', emoji: '❤️', hint: 'סימן של אהבה' },
  { word: 'גלידה', emoji: '🍦', hint: 'כדור מתוק בגביע' }
];

const WORDRACE_WORDS_HE = [
  { word: 'פיל', emoji: '🐘', hint: 'חיה אפורה ענקית עם חדק ארוך' },
  { word: 'דינוזאור', emoji: '🦖', hint: 'זוחל ענק שחי פעם מזמן' },
  { word: 'אבטיח', emoji: '🍉', hint: 'פרי קיץ גדול, ירוק מבחוץ ואדום מבפנים' },
  { word: 'קשת', emoji: '🌈', hint: 'מופיעה בשמיים בצבעים אחרי הגשם' },
  { word: 'פרפר', emoji: '🦋', hint: 'חרק צבעוני שפעם היה זחל' },
  { word: 'שוקולד', emoji: '🍫', hint: 'ממתק חום ומתוק' },
  { word: 'פינגווין', emoji: '🐧', hint: 'ציפור בשחור-לבן שאוהבת קרח' },
  { word: 'דולפין', emoji: '🐬', hint: 'חיה חכמה בים שקופצת בגלים' },
  { word: 'חללית', emoji: '🚀', hint: 'טסה לחלל ולירח' },
  { word: 'גלידה', emoji: '🍦', hint: 'קינוח קר ומתוק בגביע' },
  { word: 'רכבת', emoji: '🚂', hint: 'נוסעת על פסים עם קרונות' },
  { word: 'אריה', emoji: '🦁', hint: 'מלך החיות עם רעמה' },
  { word: 'תפוח', emoji: '🍎', hint: 'פרי אדום או ירוק ומתוק' },
  { word: 'כלב', emoji: '🐶', hint: 'חברו הטוב ביותר של האדם' },
  { word: 'חתול', emoji: '🐱', hint: 'חיה שאומרת מיאו' },
  { word: 'שמש', emoji: '☀️', hint: 'מאירה ומחממת אותנו ביום' },
  { word: 'ירח', emoji: '🌙', hint: 'מאיר בשמיים בלילה' },
  { word: 'אופניים', emoji: '🚲', hint: 'רוכבים עליהם עם שני גלגלים' },
  { word: 'עץ', emoji: '🌳', hint: 'גזע ועלים ירוקים' },
  { word: 'דג', emoji: '🐟', hint: 'שוחה במים עם סנפירים' },
  { word: 'כדור', emoji: '⚽', hint: 'משחקים איתו ברגל או בכדורסל' },
  { word: 'מטוס', emoji: '✈️', hint: 'טס גבוה בשמיים עם כנפיים' },
  { word: 'אונייה', emoji: '🚢', hint: 'כלי שיט גדול ששט בים' },
  { word: 'כוכב', emoji: '⭐', hint: 'מנצנץ בשמיים בלילה' },
  { word: 'לב', emoji: '❤️', hint: 'סימן של אהבה' },
  { word: 'פרח', emoji: '🌸', hint: 'צומח בגינה עם עלי כותרת' },
  { word: 'ציפור', emoji: '🐦', hint: 'עפה בשמיים ושרה בבוקר' },
  { word: 'דבורה', emoji: '🐝', hint: 'מכינה דבש ומזמזמת' },
  { word: 'צפרדע', emoji: '🐸', hint: 'קופצת ליד המים ואומרת קווה-קווה' },
  { word: 'קוף', emoji: '🐒', hint: 'אוהב בננות ומטפס על עצים' },
  { word: 'ארנב', emoji: '🐇', hint: 'קופץ מהר ואוהב גזר' },
  { word: 'עכבר', emoji: '🐭', hint: 'קטן ומהיר, אוהב גבינה' },
  { word: 'תרנגול', emoji: '🐓', hint: 'קורא קוקוריקו בבוקר' },
  { word: 'פרה', emoji: '🐄', hint: 'נותנת חלב ואומרת מו' },
  { word: 'כבשה', emoji: '🐑', hint: 'בעלת צמר רך ואומרת מה' },
  { word: 'ברווז', emoji: '🦆', hint: 'שוחה בבריכה ואומר גע-גע' },
  { word: 'ינשוף', emoji: '🦉', hint: 'ציפור שערה בלילה' },
  { word: 'נחש', emoji: '🐍', hint: 'זוחל ארוך בלי רגליים' },
  { word: 'צב', emoji: '🐢', hint: 'הולך לאט עם שריון על הגב' },
  { word: 'לוויתן', emoji: '🐋', hint: 'החיה הכי גדולה באוקיינוס' },
  { word: 'סרטן', emoji: '🦀', hint: 'הולך הצידה בחוף הים עם צבתות' },
  { word: 'בננה', emoji: '🍌', hint: 'פרי צהוב ומאורך שקופים אוהבים' },
  { word: 'תפוז', emoji: '🍊', hint: 'פרי הדר כתום ועסיסי' },
  { word: 'אגס', emoji: '🍐', hint: 'פרי מתוק שרחב יותר למטה' },
  { word: 'ענבים', emoji: '🍇', hint: 'אשכול פירות קטנים ומתוקים' },
  { word: 'תות', emoji: '🍓', hint: 'פרי אדום ומתוק עם נקודות' },
  { word: 'עוגה', emoji: '🎂', hint: 'אוכלים בימי הולדת עם נרות' },
  { word: 'פיצה', emoji: '🍕', hint: 'מאפה עגול עם גבינה ורוטב עגבניות' },
  { word: 'מכונית', emoji: '🚗', hint: 'נוסעת על הכביש עם ארבעה גלגלים' },
  { word: 'אוטובוס', emoji: '🚌', hint: 'כלי רכב גדול שמסיע הרבה נוסעים' },
  { word: 'משאית', emoji: '🚚', hint: 'רכב גדול שמוביל מטענים' },
  { word: 'סירה', emoji: '⛵', hint: 'שט על המים באגם או בים' },
  { word: 'בית', emoji: '🏠', hint: 'מקום לגור בו עם קירות וגג' },
  { word: 'ספר', emoji: '📚', hint: 'יש בו דפים, מילים וסיפורים' },
  { word: 'עיפרון', emoji: '✏️', hint: 'כותבים ומציירים איתו על נייר' },
  { word: 'מפתח', emoji: '🔑', hint: 'פותח דלתות ומנעולים' },
  { word: 'שעון', emoji: '⏰', hint: 'מראה לנו מה השעה' },
  { word: 'מטרית', emoji: '☔', hint: 'מגינה עלינו מפני הגשם' },
  { word: 'כובע', emoji: '🧢', hint: 'חובשים על הראש מפני השמש' },
  { word: 'נעל', emoji: '👟', hint: 'נועלים על הרגל לפני שיוצאים' },
  { word: 'גמל', emoji: '🐪', hint: 'חי במדבר עם דבשת' },
  { word: 'סוס', emoji: '🐴', hint: 'דוהר מהר בשדה' },
  { word: 'דבש', emoji: '🍯', hint: 'מתוק ומכינות אותו דבורים' },
  { word: 'לחם', emoji: '🍞', hint: 'אופים אותו בתנור' },
  { word: 'מים', emoji: '💧', hint: 'שותים אותם כשצמאים' },
  { word: 'זברה', emoji: '🦓', hint: 'חיה עם פסים שחורים ולבנים' },
  { word: 'גירפה', emoji: '🦒', hint: 'חיה גבוהה מאוד עם צוואר ארוך' },
  { word: 'קנגורו', emoji: '🦘', hint: 'חיה שקופצת בניתורים גדולים' },
  { word: 'דוב', emoji: '🐻', hint: 'חיה גדולה ופרוותית' },
  { word: 'שועל', emoji: '🦊', hint: 'חיה ערמומית עם זנב עבה' },
  { word: 'זאב', emoji: '🐺', hint: 'מיילל בלילה ביער' },
  { word: 'נמר', emoji: '🐆', hint: 'חתול גדול ומהיר עם חברבורות' },
  { word: 'חזיר', emoji: '🐷', hint: 'חיה ורודה שאומרת אוינק' },
  { word: 'תרנגולת', emoji: '🐔', hint: 'מטילה ביצים בלול' },
  { word: 'אפרוח', emoji: '🐥', hint: 'גוזל צהוב ורך' },
  { word: 'טווס', emoji: '🦚', hint: 'ציפור עם זנב נוצות צבעוני' },
  { word: 'תוכי', emoji: '🦜', hint: 'ציפור צבעונית שיודעת לחקות קולות' },
  { word: 'ברבור', emoji: '🦢', hint: 'ציפור לבנה ואלגנטית באגם' },
  { word: 'יונה', emoji: '🕊️', hint: 'ציפור לבנה שמסמלת שלום' },
  { word: 'נשר', emoji: '🦅', hint: 'עוף דורס גדול שעף גבוה' },
  { word: 'עטלף', emoji: '🦇', hint: 'יונק מעופף שפעיל בלילה' },
  { word: 'קיפוד', emoji: '🦔', hint: 'חיה קטנה מכוסה קוצים' },
  { word: 'סנאי', emoji: '🐿️', hint: 'אוהב אגוזים ומטפס על עצים' },
  { word: 'חילזון', emoji: '🐌', hint: 'הולך לאט מאוד עם בית על הגב' },
  { word: 'נמלה', emoji: '🐜', hint: 'חרק קטן וחרוץ שעובד בקבוצה' },
  { word: 'חיפושית', emoji: '🐞', hint: 'חיפושית אדומה עם נקודות שחורות' },
  { word: 'עכביש', emoji: '🕷️', hint: 'טווה קורים עם שמונה רגליים' },
  { word: 'תמנון', emoji: '🐙', hint: 'חיה ימית עם שמונה זרועות' },
  { word: 'כריש', emoji: '🦈', hint: 'דג טורף גדול באוקיינוס' },
  { word: 'מדוזה', emoji: '🪼', hint: 'חיה שקופה ורכה שצפה במים' },
  { word: 'צדף', emoji: '🐚', hint: 'נמצא בחוף הים' },
  { word: 'אבנים', emoji: '🪨', hint: 'נמצאות על הקרקע או בשביל' },
  { word: 'הר', emoji: '⛰️', hint: 'מקום גבוה מאוד בטבע' },
  { word: 'חוף', emoji: '🏖️', hint: 'חול, שמש וים' },
  { word: 'אי', emoji: '🏝️', hint: 'פיסת יבשה מוקפת מים מכל הצדדים' },
  { word: 'מדבר', emoji: '🏜️', hint: 'מקום חם ויבש עם חול' },
  { word: 'יער', emoji: '🌲', hint: 'מקום עם המון עצים' },
  { word: 'נהר', emoji: '🏞️', hint: 'מים שזורמים במסלול ארוך' },
  { word: 'אגם', emoji: '🌊', hint: 'מקור מים מתוקים מוקף יבשה' },
  { word: 'שלג', emoji: '❄️', hint: 'קר ולבן, יורד בחורף' },
  { word: 'ברק', emoji: '⚡', hint: 'הבזק אור בשמיים בסערה' },
  { word: 'ענן', emoji: '☁️', hint: 'לבן או אפור בשמיים' },
  { word: 'רוח', emoji: '💨', hint: 'מניעה את העלים והעצים' },
  { word: 'אש', emoji: '🔥', hint: 'חמה ומאירה' },
  { word: 'לימון', emoji: '🍋', hint: 'פרי הדר צהוב וחמוץ' },
  { word: 'אפרסק', emoji: '🍑', hint: 'פרי קיץ רך ומתוק' },
  { word: 'דובדבן', emoji: '🍒', hint: 'פרי קטן ואדום עם גלעין' },
  { word: 'מנגו', emoji: '🥭', hint: 'פרי טרופי מתוק וריחני' },
  { word: 'אננס', emoji: '🍍', hint: 'פרי צהוב עם כתר עלים למעלה' },
  { word: 'קוקוס', emoji: '🥥', hint: 'פרי קשה מבחוץ עם מים בפנים' },
  { word: 'גזר', emoji: '🥕', hint: 'ירק כתום שארנבים אוהבים' },
  { word: 'מלפפון', emoji: '🥒', hint: 'ירק ירוק ורענן לסלט' },
  { word: 'עגבנייה', emoji: '🍅', hint: 'ירק אדום ועגול' },
  { word: 'בצל', emoji: '🧅', hint: 'ירק עם שכבות שחותכים למטבח' },
  { word: 'תירס', emoji: '🌽', hint: 'קלח צהוב מלא גרעינים' },
  { word: 'פטרייה', emoji: '🍄', hint: 'צומחת ביער אחרי הגשם' },
  { word: 'אגוז', emoji: '🥜', hint: 'פרי יבש וקשה בקליפה' },
  { word: 'דבשון', emoji: '🍯', hint: 'צנצנת מתוקה של דבש' },
  { word: 'חלב', emoji: '🥛', hint: 'משקה לבן ובריא' },
  { word: 'מיץ', emoji: '🧃', hint: 'משקה מתוק מפירות' },
  { word: 'קפה', emoji: '☕', hint: 'משקה חם שמבוגרים שותים בבוקר' },
  { word: 'תה', emoji: '🍵', hint: 'משקה חם עם עלים או נענע' },
  { word: 'מרק', emoji: '🍲', hint: 'אוכל חם בקערה, נהדר בחורף' },
  { word: 'סלט', emoji: '🥗', hint: 'ירקות חתוכים בקערה' },
  { word: 'אורז', emoji: '🍚', hint: 'גרגרים לבנים שמבשלים לארוחה' },
  { word: 'פסטה', emoji: '🍝', hint: 'מאכל איטלקי טעים' },
  { word: 'ביצה', emoji: '🥚', hint: 'יש לה קליפה ואוכלים אותה לארוחת בוקר' },
  { word: 'גבינה', emoji: '🧀', hint: 'מוצר חלב טעים' },
  { word: 'עוף', emoji: '🍗', hint: 'מאכל חם לארוחת צהריים' },
  { word: 'דגים', emoji: '🐟', hint: 'מאכל מהים' },
  { word: 'סוכרייה', emoji: '🍬', hint: 'ממתק קטן ומתוק' },
  { word: 'עוגיות', emoji: '🍪', hint: 'מאפים קטנים ומתוקים' },
  { word: 'פופקורן', emoji: '🍿', hint: 'חטיף תירס תפוח לסרט' },
  { word: 'אופנוע', emoji: '🏍️', hint: 'כלי רכב מהיר על שני גלגלים' },
  { word: 'קורקינט', emoji: '🛴', hint: 'נוסעים עליו בעמידה ודוחפים ברגל' },
  { word: 'מסוק', emoji: '🚁', hint: 'כלי טיס עם להבים שמסתובבים למעלה' },
  { word: 'רקטה', emoji: '🚀', hint: 'טסה מהר מאוד לחלל' },
  { word: 'טרקטור', emoji: '🚜', hint: 'רכב כבד שעובד בשדות' },
  { word: 'אמבולנס', emoji: '🚑', hint: 'רכב הצלה עם סירנה' },
  { word: 'כבאי', emoji: '🚒', hint: 'משאית אדומה שמכבה שריפות' },
  { word: 'משטרה', emoji: '🚓', hint: 'רכב של שוטרים' },
  { word: 'מונית', emoji: '🚕', hint: 'מכונית שמסיעה נוסעים בתשלום' },
  { word: 'גשר', emoji: '🌉', hint: 'עובר מעל כביש, נחל או תהום' },
  { word: 'דרך', emoji: '🛣️', hint: 'מסלול שמוביל ממקום למקום' },
  { word: 'תחנה', emoji: '🚉', hint: 'מקום שבו עוצרים אוטובוס או רכבת' },
  { word: 'נמל', emoji: '⚓', hint: 'מקום שבו עוגנות אוניות וסירות' },
  { word: 'עיר', emoji: '🏙️', hint: 'מקום גדול עם בניינים ורחובות' },
  { word: 'כפר', emoji: '🏡', hint: 'יישוב קטן ושקט' },
  { word: 'חדר', emoji: '🚪', hint: 'חלק בתוך הבית' },
  { word: 'דלת', emoji: '🚪', hint: 'פותחים וסוגרים כדי להיכנס או לצאת' },
  { word: 'חלון', emoji: '🪟', hint: 'זכוכית בקיר שמכניסה אור ונוף' },
  { word: 'מיטה', emoji: '🛏️', hint: 'ישנים עליה בלילה' },
  { word: 'כיסא', emoji: '🪑', hint: 'יושבים עליו' },
  { word: 'שולחן', emoji: '🪑', hint: 'אוכלים או עובדים עליו' },
  { word: 'מנורה', emoji: '💡', hint: 'נותנת אור בחדר' },
  { word: 'טלוויזיה', emoji: '📺', hint: 'צופים בה בתוכניות ובסרטים' },
  { word: 'מחשב', emoji: '💻', hint: 'מכשיר שעובדים ומשחקים בו' },
  { word: 'טלפון', emoji: '📱', hint: 'מתקשרים ושולחים הודעות' },
  { word: 'מצלמה', emoji: '📷', hint: 'מצלמים בה תמונות' },
  { word: 'גיטרה', emoji: '🎸', hint: 'כלי נגינה עם מיתרים' },
  { word: 'פסנתר', emoji: '🎹', hint: 'כלי נגינה עם קלידים שחורים ולבנים' },
  { word: 'תוף', emoji: '🥁', hint: 'כלי נגינה שמכים עליו במקלות' },
  { word: 'חצוצרה', emoji: '🎺', hint: 'כלי נשיפה מתכתי' },
  { word: 'כינור', emoji: '🎻', hint: 'כלי נגינה עם קשת ומיתרים' },
  { word: 'שיר', emoji: '🎵', hint: 'מנגינה ששרים' },
  { word: 'ריקוד', emoji: '💃', hint: 'זזים לפי הקצב והמוזיקה' },
  { word: 'ציור', emoji: '🎨', hint: 'תמונה שמציירים בצבעים' },
  { word: 'מכחול', emoji: '🖌️', hint: 'צובעים איתו על בד או נייר' },
  { word: 'מספריים', emoji: '✂️', hint: 'גוזרים איתם נייר' },
  { word: 'דבק', emoji: '🧴', hint: 'מדביקים איתו חלקים יחד' },
  { word: 'מחברת', emoji: '📓', hint: 'כותבים בה שיעורים ורעיונות' },
  { word: 'עט', emoji: '🖊️', hint: 'כותבים איתו בדיו' },
  { word: 'תיק', emoji: '🎒', hint: 'לוקחים לבית הספר או לטיול' },
  { word: 'מזוודה', emoji: '🧳', hint: 'אורזים בה בגדים לנסיעה' },
  { word: 'כרטיס', emoji: '🎟️', hint: 'נכנסים איתו להצגה, סרט או נסיעה' },
  { word: 'מטבע', emoji: '🪙', hint: 'כסף עגול ממתכת' },
  { word: 'שטר', emoji: '💵', hint: 'כסף מנייר' },
  { word: 'אוצר', emoji: '💎', hint: 'דברים יקרים וחשובים שמוצאים' },
  { word: 'כתר', emoji: '👑', hint: 'חובשים על הראש למלך או מלכה' },
  { word: 'יהלום', emoji: '💎', hint: 'אבן יקרה ונוצצת' },
  { word: 'טבעת', emoji: '💍', hint: 'עונדים על האצבע' },
  { word: 'מתנה', emoji: '🎁', hint: 'עטופה יפה ונותנים באהבה' },
  { word: 'בלון', emoji: '🎈', hint: 'ממלאים באוויר או בהליום למסיבה' },
  { word: 'מסיבה', emoji: '🎉', hint: 'חוגגים בה עם חברים ומשפחה' },
  { word: 'חג', emoji: '🎊', hint: 'יום מיוחד עם מנהגים ושמחה' },
  { word: 'שבת', emoji: '🕯️', hint: 'יום מנוחה ומפגש משפחתי' },
  { word: 'משפחה', emoji: '👨‍👩‍👧‍👦', hint: 'הורים, סבים, ילדים ואחים' },
  { word: 'סבא', emoji: '👴', hint: 'אבא של אבא או אמא' },
  { word: 'סבתא', emoji: '👵', hint: 'אמא של אבא או אמא' },
  { word: 'ילד', emoji: '🧒', hint: 'צעיר שגדל ולומד' },
  { word: 'ילדה', emoji: '👧', hint: 'צעירה שגדלה ולומדת' },
  { word: 'חבר', emoji: '🤝', hint: 'מישהו שאוהבים לשחק ולבלות איתו' },
  { word: 'רופא', emoji: '🩺', hint: 'עוזר לנו כשאנחנו חולים' },
  { word: 'אחות', emoji: '👩‍⚕️', hint: 'מטפלת ומסייעת במרפאה או בבית חולים' },
  { word: 'מורה', emoji: '👩‍🏫', hint: 'מלמד ומסביר דברים חדשים' },
  { word: 'טבח', emoji: '👨‍🍳', hint: 'מבשל אוכל טעים' },
  { word: 'שוטר', emoji: '👮', hint: 'שומר על הסדר והביטחון' },
  { word: 'אסטרונאוט', emoji: '🧑‍🚀', hint: 'טס לחלל' },
  { word: 'קוסם', emoji: '🎩', hint: 'עושה קסמים מפתיעים' },
  { word: 'ליצן', emoji: '🤡', hint: 'מצחיק ילדים עם אף אדום' },
  { word: 'חלום', emoji: '💭', hint: 'רואים אותו בזמן שישנים' },
  { word: 'שמחה', emoji: '😄', hint: 'הרגשה טובה ומאושרת' },
  { word: 'צחוק', emoji: '😂', hint: 'קול שמשמיעים כשמשהו מצחיק' },
  { word: 'חיבוק', emoji: '🤗', hint: 'נותנים כשאוהבים או מתגעגעים' },
  { word: 'נשיקה', emoji: '😘', hint: 'סימן של חיבה ואהבה' },
  { word: 'בוקר', emoji: '🌅', hint: 'תחילת היום כשהשמש עולה' },
  { word: 'צהריים', emoji: '🌞', hint: 'אמצע היום' },
  { word: 'ערב', emoji: '🌇', hint: 'כשהשמש שוקעת והיום נגמר' },
  { word: 'לילה', emoji: '🌃', hint: 'זמן השינה והכוכבים' },
  { word: 'קיץ', emoji: '☀️', hint: 'העונה הכי חמה בשנה' },
  { word: 'חורף', emoji: '🌧️', hint: 'העונה שבה יורד גשם וקר' },
  { word: 'אביב', emoji: '🌷', hint: 'העונה שבה פורחים פרחים' },
  { word: 'סתיו', emoji: '🍂', hint: 'העונה שבה נושרים עלים' },
  { word: 'צבע', emoji: '🎨', hint: 'אדום, כחול, צהוב, ירוק ועוד' },
  { word: 'מספר', emoji: '🔢', hint: 'אחד, שתיים, שלוש, ארבע' },
  { word: 'אות', emoji: '🔤', hint: 'חלק ממילה שכותבים וקוראים' },
  { word: 'מילה', emoji: '💬', hint: 'מורכבת מאותיות ויש לה משמעות' },
  { word: 'סיפור', emoji: '📖', hint: 'מעשייה שקוראים או מספרים' },
  { word: 'חידה', emoji: '🧩', hint: 'שאלה שצריך לחשוב כדי לפתור' },
  { word: 'משחק', emoji: '🎲', hint: 'פעילות מהנה שמשחקים יחד' },
  { word: 'ניצחון', emoji: '🏆', hint: 'כשמנצחים במשחק או בתחרות' },
  { word: 'מדליה', emoji: '🥇', hint: 'עיגול זהב שמקבלים על הישג' },
  { word: 'גביע', emoji: '🏆', hint: 'פרס שנותנים למנצחים' },
  { word: 'דגל', emoji: '🏳️', hint: 'בד עם סמל או צבעים של מקום' },
  { word: 'מפה', emoji: '🗺️', hint: 'מראה דרכים, מקומות ומדינות' },
  { word: 'מצפן', emoji: '🧭', hint: 'עוזר לדעת לאן פונים' },
  { word: 'גלגל', emoji: '🛞', hint: 'עגול ומסתובב' },
  { word: 'מנוע', emoji: '⚙️', hint: 'מפעיל מכונית, מטוס או סירה' },
  { word: 'סוללה', emoji: '🔋', hint: 'נותנת חשמל למכשירים' },
  { word: 'פנס', emoji: '🔦', hint: 'מאיר בחושך' },
  { word: 'מראה', emoji: '🪞', hint: 'רואים בה את ההשתקפות שלנו' },
  { word: 'מסרק', emoji: '🪮', hint: 'מסרקים בו את השיער' },
  { word: 'מברשת', emoji: '🪥', hint: 'מצחצחים בה שיניים' },
  { word: 'סבון', emoji: '🧼', hint: 'שוטפים איתו ידיים וגוף' },
  { word: 'מגבת', emoji: '🧺', hint: 'מתנגבים בה אחרי מקלחת' },
  { word: 'סל', emoji: '🧺', hint: 'אוספים ונושאים בו דברים' },
  { word: 'קופסה', emoji: '📦', hint: 'שומרים בתוכה חפצים' },
  { word: 'בקבוק', emoji: '🍾', hint: 'שומרים בו מים או משקה' },
  { word: 'כוס', emoji: '🥛', hint: 'שותים ממנה' },
  { word: 'צלחת', emoji: '🍽️', hint: 'שמים עליה אוכל' },
  { word: 'כפית', emoji: '🥄', hint: 'אוכלים איתה מרק או יוגורט' },
  { word: 'מזלג', emoji: '🍴', hint: 'נועצים ואוכלים איתו' },
  { word: 'סכין', emoji: '🔪', hint: 'חותכים איתו אוכל' },
  { word: 'דגלון', emoji: '🚩', hint: 'דגל קטן' },
  { word: 'שער', emoji: '🥅', hint: 'מבקיעים אליו כדור במשחק' }
];

const SPOT_DIFF_ROUNDS = [
  {
    title: 'Sunny Park',
    base: ['☀️', '🌳', '🐶', '🌸', '⚽', '🦋', '🍦', '🎈', '🚲'],
    diffs: [
      { idx: 2, item: '🐱' },
      { idx: 6, item: '🍕' },
      { idx: 8, item: '🚗' }
    ]
  },
  {
    title: 'Space Adventure',
    base: ['🚀', '🌙', '⭐', '👽', '🪐', '🛸', '☄️', '🌟', '🛰️'],
    diffs: [
      { idx: 0, item: '✈️' },
      { idx: 3, item: '🤖' },
      { idx: 7, item: '☀️' }
    ]
  },
  {
    title: 'Ocean Friends',
    base: ['🐬', '🐳', '🦀', '🐠', '🐙', '⛵', '🐚', '🦈', '🏖️'],
    diffs: [
      { idx: 1, item: '🐘' },
      { idx: 4, item: '🦖' },
      { idx: 5, item: '🚂' }
    ]
  }
];

const HE_EQUIV = {
  'כ': ['כ', 'ך'],
  'ך': ['כ', 'ך'],
  'מ': ['מ', 'ם'],
  'ם': ['מ', 'ם'],
  'נ': ['נ', 'ן'],
  'ן': ['נ', 'ן'],
  'פ': ['פ', 'ף'],
  'ף': ['פ', 'ף'],
  'צ': ['צ', 'ץ'],
  'ץ': ['צ', 'ץ']
};

function expandHebrewGuess(letter) {
  return HE_EQUIV[letter] || [letter];
}

function isHebrewLetterRevealed(wordChar, guessedList) {
  if (guessedList.includes(wordChar)) return true;
  const equivs = HE_EQUIV[wordChar] || [wordChar];
  return equivs.some((alt) => guessedList.includes(alt));
}

function cleanHebrewInput(raw) {
  return String(raw || '')
    .split('')
    .filter((ch) => /^[א-ת]$/.test(ch))
    .join('')
    .slice(0, 12);
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}


function randMathInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateMathProblem(room, opMode = '+-', level = 'easy') {
  const activeOp = opMode === 'all' ? ['+-', '*', '/', '%'][randMathInt(0, 3)] : opMode;
  let a = 0, b = 0, op = '+', answer = 0;

  if (activeOp === '+-') {
    if (Math.random() < 0.55) {
      op = '+';
      if (level === 'easy') {
        if (Math.random() < 0.4) { a = 10; b = 10; }
        else { a = randMathInt(1, 12); b = randMathInt(1, 12); }
      } else if (level === 'medium') {
        a = randMathInt(10, 40); b = randMathInt(10, 30);
      } else {
        a = randMathInt(35, 120); b = randMathInt(20, 95);
      }
      answer = a + b;
    } else {
      op = '-';
      if (level === 'easy') {
        a = randMathInt(5, 20); b = randMathInt(1, a);
      } else if (level === 'medium') {
        a = randMathInt(20, 60); b = randMathInt(5, Math.min(25, a));
      } else {
        a = randMathInt(50, 150); b = randMathInt(15, Math.min(75, a));
      }
      answer = a - b;
    }
  } else if (activeOp === '*') {
    op = '×';
    if (level === 'easy') {
      a = randMathInt(2, 6); b = randMathInt(2, 6);
    } else if (level === 'medium') {
      if (Math.random() < 0.35) { a = 10; b = 20; }
      else { a = randMathInt(3, 12); b = randMathInt(3, 12); }
    } else {
      if (Math.random() < 0.35) { a = 10; b = 20; }
      else { a = randMathInt(6, 20); b = randMathInt(5, 18); }
    }
    answer = a * b;
  } else if (activeOp === '/') {
    op = '÷';
    if (level === 'easy') {
      b = randMathInt(2, 5); answer = randMathInt(1, 6); a = b * answer;
    } else if (level === 'medium') {
      b = randMathInt(3, 10); answer = randMathInt(2, 10); a = b * answer;
    } else {
      b = randMathInt(5, 12); answer = randMathInt(4, 15); a = b * answer;
    }
  } else {
    op = '%';
    if (level === 'easy') {
      b = randMathInt(2, 5); a = randMathInt(b + 1, 15);
    } else if (level === 'medium') {
      b = randMathInt(3, 9); a = randMathInt(b + 2, 35);
    } else {
      b = randMathInt(4, 12); a = randMathInt(b + 5, 75);
    }
    answer = a % b;
  }

  let candidate = { question: `${a} ${op} ${b} = ?`, answer };
  const blocked = new Set((room && room.recentMathQuestions ? room.recentMathQuestions : []).slice(-12));
  if (blocked.has(candidate.question)) {
    const altB = b + 1;
    let altAns = answer;
    if (op === '+') altAns = a + altB;
    else if (op === '-') altAns = Math.max(0, a - altB);
    else if (op === '×') altAns = a * altB;
    else if (op === '÷') { a = b * (answer + 1); altAns = answer + 1; }
    else if (op === '%') altAns = a % altB;
    candidate = { question: `${a} ${op} ${altB} = ?`, answer: altAns };
  }

  if (room) {
    room.recentMathQuestions = [...(room.recentMathQuestions || []), candidate.question].slice(-30);
  }

  const choicesSet = new Set([candidate.answer]);
  while (choicesSet.size < 4) {
    const delta = randMathInt(1, Math.max(4, Math.min(12, Math.floor(Math.abs(candidate.answer) * 0.4) + 2))) * (Math.random() < 0.5 ? -1 : 1);
    choicesSet.add(Math.max(0, candidate.answer + delta));
  }

  return {
    question: candidate.question,
    answer: candidate.answer,
    options: shuffleArray(Array.from(choicesSet))
  };
}

function createMathGameState(starter = 1, room = null) {
  const opMode = (room && room.mathOpMode) || '+-';
  const level = (room && room.mathLevel) || 'easy';
  const prob = generateMathProblem(room, opMode, level);
  return {
    opMode,
    level,
    question: prob.question,
    answer: prob.answer,
    options: prob.options,
    streak: { 1: 0, 2: 0 },
    targetWins: 5,
    feedback: 'Pick the right answer!',
    currentTurn: starter,
    roundStarter: starter,
    gameOver: false,
    winner: 0
  };
}

const rooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

function emptyC4Board() {
  return Array.from({ length: C4_ROWS }, () => Array(C4_COLS).fill(0));
}

function checkC4Win(board, row, col, player) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const line = [[row, col]];
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && board[r][c] === player) {
        line.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}

function checkTTTWin(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a] !== 0 && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

function createShuffledMemoryDeck() {
  const deck = [];
  MEMORY_PAIRS.forEach((item) => {
    deck.push({ pairId: item.id, icon: item.icon, label: item.label, flipped: false, matchedBy: 0 });
    deck.push({ pairId: item.id, icon: item.icon, label: item.label, flipped: false, matchedBy: 0 });
  });
  return shuffleArray(deck);
}

function pickRandomHangmanWord(lang = 'en') {
  const list = lang === 'he' ? HANGMAN_WORDS_HE : HANGMAN_WORDS_EN;
  return list[Math.floor(Math.random() * list.length)];
}

function pickRandomPictionaryPrompt(lang = 'en') {
  const list = lang === 'he' ? PICTIONARY_PROMPTS_HE : PICTIONARY_PROMPTS_EN;
  return list[Math.floor(Math.random() * list.length)];
}

function initCheckersBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = 2;
        else if (r > 4) b[r][c] = 1;
      }
    }
  }
  return b;
}

function ownerOfChecker(piece) {
  if (piece === 1 || piece === 3) return 1;
  if (piece === 2 || piece === 4) return 2;
  return 0;
}

function isKingChecker(piece) {
  return piece === 3 || piece === 4;
}

function getCheckerDirs(piece) {
  if (isKingChecker(piece)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  if (piece === 1) return [[-1, -1], [-1, 1]];
  if (piece === 2) return [[1, -1], [1, 1]];
  return [];
}

function countCheckerPieces(board, player) {
  let count = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (ownerOfChecker(board[r][c]) === player) count++;
    }
  }
  return count;
}

function validateFreeCheckerMove(board, player, fromR, fromC, toR, toC) {
  if (
    !Number.isInteger(fromR) || !Number.isInteger(fromC) ||
    !Number.isInteger(toR) || !Number.isInteger(toC)
  ) return null;
  if (fromR < 0 || fromR >= 8 || fromC < 0 || fromC >= 8 || toR < 0 || toR >= 8 || toC < 0 || toC >= 8) return null;

  const piece = board[fromR][fromC];
  if (ownerOfChecker(piece) !== player) return null;
  if (board[toR][toC] !== 0) return null;

  const dr = toR - fromR;
  const dc = toC - fromC;
  const opp = player === 1 ? 2 : 1;
  const allowedDirs = getCheckerDirs(piece);

  if (Math.abs(dr) === 1 && Math.abs(dc) === 1) {
    if (allowedDirs.some(([adr, adc]) => adr === dr && adc === dc)) {
      return { fromR, fromC, toR, toC };
    }
    return null;
  }

  if (Math.abs(dr) === 2 && Math.abs(dc) === 2) {
    const stepR = dr / 2;
    const stepC = dc / 2;
    if (allowedDirs.some(([adr, adc]) => adr === stepR && adc === stepC)) {
      const midR = fromR + stepR;
      const midC = fromC + stepC;
      if (ownerOfChecker(board[midR][midC]) === opp) {
        return { fromR, fromC, toR, toC, capR: midR, capC: midC };
      }
    }
    return null;
  }

  return null;
}

function createSpotDiffState(starter = 1, roundIndex = 0) {
  const tpl = SPOT_DIFF_ROUNDS[roundIndex % SPOT_DIFF_ROUNDS.length];
  const rightGrid = tpl.base.slice();
  tpl.diffs.forEach((d) => {
    rightGrid[d.idx] = d.item;
  });
  return {
    roundIndex,
    title: tpl.title,
    leftGrid: tpl.base.slice(),
    rightGrid,
    diffIndices: tpl.diffs.map((d) => d.idx),
    found: [],
    currentTurn: starter,
    roundStarter: starter,
    gameOver: false,
    winner: 0
  };
}

function createWordraceHeState(starter = 1) {
  const item = WORDRACE_WORDS_HE[Math.floor(Math.random() * WORDRACE_WORDS_HE.length)];
  const chars = item.word.split('');
  const distractors = ['א', 'ב', 'ה', 'ו', 'י', 'כ', 'ל', 'מ', 'נ', 'ר', 'ש', 'ת'];
  const tilePool = chars.slice();
  while (tilePool.length < 8) {
    const pick = distractors[Math.floor(Math.random() * distractors.length)];
    tilePool.push(pick);
  }
  const tiles = shuffleArray(tilePool).map((ch, idx) => ({
    id: idx,
    letter: ch,
    used: false
  }));
  return {
    secretWord: item.word,
    emoji: item.emoji,
    hint: item.hint,
    tiles,
    pickedIndices: [],
    currentTurn: starter,
    roundStarter: starter,
    lastStatus: 'סדרו את האותיות למילה הנכונה!',
    gameOver: false,
    winner: 0
  };
}

function createFreshGameState(gameType, starter = 1, extra = {}) {
  if (gameType === 'tictactoe') {
    return {
      board: Array(9).fill(0),
      currentTurn: starter,
      roundStarter: starter,
      gameOver: false,
      winningLine: [],
      winner: 0
    };
  }
  if (gameType === 'memory') {
    return {
      cards: createShuffledMemoryDeck(),
      flippedIndices: [],
      lockBoard: false,
      currentTurn: starter,
      roundStarter: starter,
      matchedCounts: { 1: 0, 2: 0 },
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'dots') {
    const boxesCount = DAB_DOTS - 1;
    return {
      dots: DAB_DOTS,
      hEdges: Array.from({ length: DAB_DOTS }, () => Array(boxesCount).fill(0)),
      vEdges: Array.from({ length: boxesCount }, () => Array(DAB_DOTS).fill(0)),
      boxes: Array.from({ length: boxesCount }, () => Array(boxesCount).fill(0)),
      boxCounts: { 1: 0, 2: 0 },
      currentTurn: starter,
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'hangman') {
    const lang = extra.lang === 'he' ? 'he' : 'en';
    const item = pickRandomHangmanWord(lang);
    return {
      lang,
      secretWord: item.word,
      emoji: item.emoji,
      hint: item.hint,
      guessed: [],
      wrongCount: 0,
      maxWrong: 6,
      phase: 'playing',
      setter: starter === 1 ? 2 : 1,
      guesser: starter,
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'checkers') {
    return {
      board: initCheckersBoard(),
      currentTurn: starter,
      roundStarter: starter,
      lastMove: null,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'drawing') {
    const lang = extra.lang === 'he' ? 'he' : 'en';
    const prompt = pickRandomPictionaryPrompt(lang);
    return {
      lang,
      drawer: starter,
      guesser: starter === 1 ? 2 : 1,
      secretWord: prompt.word,
      emoji: prompt.emoji,
      hint: prompt.hint,
      strokes: [],
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'spotdiff') {
    return createSpotDiffState(starter, extra.roundIndex || 0);
  }
  if (gameType === 'wordrace') {
    return createWordraceHeState(starter);
  }
  if (gameType === 'math') {
    return createMathGameState(starter, extra.room || null);
  }
  return {
    board: emptyC4Board(),
    currentTurn: starter,
    roundStarter: starter,
    gameOver: false,
    winningCells: [],
    winner: 0
  };
}

function sanitizeGameType(raw) {
  const allowed = [
    'connect4',
    'tictactoe',
    'memory',
    'dots',
    'hangman',
    'checkers',
    'drawing',
    'spotdiff',
    'wordrace',
    'math'
  ];
  return allowed.includes(raw) ? raw : 'connect4';
}

function sendJSON(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function clearMemoryTimer(room) {
  if (room && room.memoryTimer) {
    clearTimeout(room.memoryTimer);
    room.memoryTimer = null;
  }
}

function sanitizeHangmanStateForPlayer(st, playerNum) {
  const isHeb = (st.lang || 'en') === 'he';
  const revealAll = st.gameOver || (st.phase === 'setup' && st.setter === playerNum);
  const maskedChars = st.secretWord.split('').map((ch) => {
    const shown = revealAll || (isHeb ? isHebrewLetterRevealed(ch, st.guessed) : st.guessed.includes(ch));
    return shown ? ch : '_';
  });
  return {
    lang: st.lang || 'en',
    maskedChars,
    wordLength: st.secretWord.length,
    emoji: st.emoji,
    hint: st.hint,
    guessed: st.guessed,
    wrongCount: st.wrongCount,
    maxWrong: st.maxWrong,
    phase: st.phase,
    setter: st.setter,
    guesser: st.guesser,
    roundStarter: st.roundStarter,
    gameOver: st.gameOver,
    winner: st.winner
  };
}

function sanitizeDrawingStateForPlayer(st, playerNum) {
  const canSeeWord = st.gameOver || st.drawer === playerNum;
  return {
    lang: st.lang || 'en',
    drawer: st.drawer,
    guesser: st.guesser,
    secretWord: canSeeWord ? st.secretWord : null,
    emoji: st.emoji,
    hint: st.hint,
    strokes: st.strokes,
    roundStarter: st.roundStarter,
    gameOver: st.gameOver,
    winner: st.winner
  };
}

function broadcastState(room) {
  const basePayload = {
    type: 'STATE',
    roomCode: room.code,
    p1Name: room.p1Name,
    p2Name: room.p2Name,
    p2Connected: Boolean(room.p2 && room.p2.readyState === 1),
    gameType: room.gameType,
    scores: room.scores
  };

  if (room.gameType === 'hangman') {
    sendJSON(room.p1, { ...basePayload, state: sanitizeHangmanStateForPlayer(room.state, 1) });
    sendJSON(room.p2, { ...basePayload, state: sanitizeHangmanStateForPlayer(room.state, 2) });
    return;
  }

  if (room.gameType === 'drawing') {
    sendJSON(room.p1, { ...basePayload, state: sanitizeDrawingStateForPlayer(room.state, 1) });
    sendJSON(room.p2, { ...basePayload, state: sanitizeDrawingStateForPlayer(room.state, 2) });
    return;
  }

  if (room.gameType === 'math' && room.state) {
    const { answer, ...publicMath } = room.state;
    sendJSON(room.p1, { ...basePayload, state: publicMath });
    sendJSON(room.p2, { ...basePayload, state: publicMath });
    return;
  }
  sendJSON(room.p1, { ...basePayload, state: room.state });
  sendJSON(room.p2, { ...basePayload, state: room.state });
}

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  const publicRoot = path.join(__dirname, 'public');
  const filePath = path.join(publicRoot, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(publicRoot)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath);
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json'
    };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.playerNum = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'CREATE') {
      const code = generateCode();
      const gameType = sanitizeGameType(msg.gameType);
      const room = {
        code,
        p1: ws,
        p2: null,
        p1Name: (msg.name || '').trim().slice(0, 16) || 'סבא',
        p2Name: 'Grandchild',
        gameType,
        mathOpMode: '+-',
        mathLevel: 'easy',
        recentMathQuestions: [],
        scores: {
          connect4: { 1: 0, 2: 0 },
          tictactoe: { 1: 0, 2: 0 },
          memory: { 1: 0, 2: 0 },
          dots: { 1: 0, 2: 0 },
          hangman: { 1: 0, 2: 0 },
          checkers: { 1: 0, 2: 0 },
          drawing: { 1: 0, 2: 0 },
          spotdiff: { 1: 0, 2: 0 },
          wordrace: { 1: 0, 2: 0 },
          math: { 1: 0, 2: 0 }
        },
        state: null,
        memoryTimer: null
      };
      room.state = createFreshGameState(gameType, 1, { lang: msg.lang, room });
        memoryTimer: null
      };
      rooms.set(code, room);
      ws.roomCode = code;
      ws.playerNum = 1;
      sendJSON(ws, { type: 'CREATED', roomCode: code, p1Name: room.p1Name, gameType });
      return;
    }

    if (msg.type === 'JOIN') {
      const code = (msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendJSON(ws, { type: 'ERROR', message: `Room ${code} not found. Check the 4 letters.` });
        return;
      }
      if (room.p2 && room.p2.readyState === 1) {
        sendJSON(ws, { type: 'ERROR', message: `Room ${code} already has 2 players.` });
        return;
      }
      room.p2 = ws;
      room.p2Name = (msg.name || '').trim().slice(0, 16) || 'Grandchild';
      ws.roomCode = code;
      ws.playerNum = 2;
      sendJSON(ws, { type: 'JOINED', roomCode: code, playerNum: 2 });
      broadcastState(room);
      return;
    }

    const room = rooms.get(ws.roomCode);
    if (!room) return;

    if (msg.type === 'SWITCH_GAME') {
      clearMemoryTimer(room);
      const nextGame = sanitizeGameType(msg.gameType);
      room.gameType = nextGame;
      room.state = createFreshGameState(nextGame, 1, { lang: msg.lang || 'en', room });
      broadcastState(room);
      return;
    }

    if (msg.type === 'RESET') {
      clearMemoryTimer(room);
      const prevStarter = room.state.roundStarter || 1;
      const nextStarter = prevStarter === 1 ? 2 : 1;
      const keepLang = room.state.lang || 'en';
      const nextRoundIdx = room.gameType === 'spotdiff' ? ((room.state.roundIndex || 0) + 1) : 0;
      room.state = createFreshGameState(room.gameType, nextStarter, { lang: keepLang, roundIndex: nextRoundIdx, room });
      broadcastState(room);
      return;
    }

    if (msg.type === 'EMOJI') {
      const target = ws.playerNum === 1 ? room.p2 : room.p1;
      sendJSON(target, { type: 'EMOJI', emoji: String(msg.emoji || '❤️').slice(0, 8) });
      return;
    }

    if (msg.type === 'MOVE') {
      const p = ws.playerNum;
      const st = room.state;

      if (room.gameType === 'math') {
        const st = room.state;
        if (!st) return;
        if (msg.action === 'SET_OP' && ['+-', '*', '/', '%', 'all'].includes(msg.opMode)) {
          room.mathOpMode = msg.opMode;
          room.state = createMathGameState(st.currentTurn || 1, room);
          broadcastState(room);
          return;
        }
        if (msg.action === 'SET_LEVEL' && ['easy', 'medium', 'hard'].includes(msg.level)) {
          room.mathLevel = msg.level;
          room.state = createMathGameState(st.currentTurn || 1, room);
          broadcastState(room);
          return;
        }
        if (msg.action === 'ANSWER' && !st.gameOver && p === st.currentTurn) {
          const chosen = Number(msg.value);
          const pName = p === 1 ? room.p1Name : room.p2Name;
          if (chosen === Number(st.answer)) {
            st.streak[p]++;
            st.feedback = `✅ ${pName} got it right! (${st.question.replace('= ?', `= ${st.answer}`)})`;
            if (st.streak[p] >= st.targetWins) {
              st.gameOver = true;
              st.winner = p;
              room.scores.math[p]++;
              broadcastState(room);
              return;
            }
          } else {
            st.feedback = `❌ Not ${chosen} — ${st.question.replace('= ?', `= ${st.answer}`)}`;
          }
          const nextProb = generateMathProblem(room, room.mathOpMode, room.mathLevel);
          st.question = nextProb.question;
          st.answer = nextProb.answer;
          st.options = nextProb.options;
          st.currentTurn = p === 1 ? 2 : 1;
          broadcastState(room);
        }
        return;
      }

      if (room.gameType === 'connect4') {
        if (st.gameOver || p !== st.currentTurn) return;
        const col = Number(msg.col);
        if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return;

        let row = -1;
        for (let r = C4_ROWS - 1; r >= 0; r--) {
          if (st.board[r][col] === 0) {
            row = r;
            break;
          }
        }
        if (row === -1) return;

        st.board[row][col] = p;
        const winLine = checkC4Win(st.board, row, col, p);
        if (winLine) {
          st.gameOver = true;
          st.winningCells = winLine;
          st.winner = p;
          room.scores.connect4[p]++;
        } else if (st.board[0].every((c) => c !== 0)) {
          st.gameOver = true;
          st.winner = 0;
        } else {
          st.currentTurn = p === 1 ? 2 : 1;
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'tictactoe') {
        if (st.gameOver || p !== st.currentTurn) return;
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= 9) return;
        if (st.board[idx] !== 0) return;

        st.board[idx] = p;
        const winRes = checkTTTWin(st.board);
        if (winRes) {
          st.gameOver = true;
          st.winningLine = winRes.line;
          st.winner = winRes.winner;
          room.scores.tictactoe[p]++;
        } else if (st.board.every((cell) => cell !== 0)) {
          st.gameOver = true;
          st.winner = 0;
        } else {
          st.currentTurn = p === 1 ? 2 : 1;
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'memory') {
        if (st.gameOver || st.lockBoard || p !== st.currentTurn) return;
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= st.cards.length) return;
        const card = st.cards[idx];
        if (card.flipped || card.matchedBy !== 0) return;

        card.flipped = true;
        st.flippedIndices.push(idx);

        if (st.flippedIndices.length === 2) {
          const [i1, i2] = st.flippedIndices;
          const c1 = st.cards[i1];
          const c2 = st.cards[i2];

          if (c1.pairId === c2.pairId) {
            c1.matchedBy = p;
            c2.matchedBy = p;
            st.matchedCounts[p]++;
            st.flippedIndices = [];

            const totalMatched = st.matchedCounts[1] + st.matchedCounts[2];
            if (totalMatched === MEMORY_PAIRS.length) {
              st.gameOver = true;
              if (st.matchedCounts[1] > st.matchedCounts[2]) {
                st.winner = 1;
                room.scores.memory[1]++;
              } else if (st.matchedCounts[2] > st.matchedCounts[1]) {
                st.winner = 2;
                room.scores.memory[2]++;
              } else {
                st.winner = 0;
              }
            }
            broadcastState(room);
          } else {
            st.lockBoard = true;
            broadcastState(room);
            clearMemoryTimer(room);
            room.memoryTimer = setTimeout(() => {
              if (!rooms.has(room.code) || room.gameType !== 'memory') return;
              c1.flipped = false;
              c2.flipped = false;
              st.flippedIndices = [];
              st.lockBoard = false;
              st.currentTurn = p === 1 ? 2 : 1;
              broadcastState(room);
            }, 1100);
          }
        } else {
          broadcastState(room);
        }
        return;
      }

      if (room.gameType === 'dots') {
        if (st.gameOver || p !== st.currentTurn) return;
        const orientation = msg.orientation;
        const r = Number(msg.r);
        const c = Number(msg.c);
        const boxesCount = st.dots - 1;

        if (orientation === 'h') {
          if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= st.dots || c < 0 || c >= boxesCount) return;
          if (st.hEdges[r][c] !== 0) return;
          st.hEdges[r][c] = p;
        } else if (orientation === 'v') {
          if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= boxesCount || c < 0 || c >= st.dots) return;
          if (st.vEdges[r][c] !== 0) return;
          st.vEdges[r][c] = p;
        } else {
          return;
        }

        let completedAny = false;
        for (let br = 0; br < boxesCount; br++) {
          for (let bc = 0; bc < boxesCount; bc++) {
            if (st.boxes[br][bc] === 0) {
              const top = st.hEdges[br][bc] !== 0;
              const bottom = st.hEdges[br + 1][bc] !== 0;
              const left = st.vEdges[br][bc] !== 0;
              const right = st.vEdges[br][bc + 1] !== 0;
              if (top && bottom && left && right) {
                st.boxes[br][bc] = p;
                st.boxCounts[p]++;
                completedAny = true;
              }
            }
          }
        }

        const totalBoxes = boxesCount * boxesCount;
        if (st.boxCounts[1] + st.boxCounts[2] === totalBoxes) {
          st.gameOver = true;
          if (st.boxCounts[1] > st.boxCounts[2]) {
            st.winner = 1;
            room.scores.dots[1]++;
          } else if (st.boxCounts[2] > st.boxCounts[1]) {
            st.winner = 2;
            room.scores.dots[2]++;
          } else {
            st.winner = 0;
          }
        } else if (!completedAny) {
          st.currentTurn = p === 1 ? 2 : 1;
        }

        broadcastState(room);
        return;
      }

      if (room.gameType === 'hangman') {
        if (msg.action === 'SWITCH_LANG') {
          const nextLang = msg.lang === 'he' ? 'he' : 'en';
          const item = pickRandomHangmanWord(nextLang);
          st.lang = nextLang;
          st.secretWord = item.word;
          st.emoji = item.emoji;
          st.hint = item.hint;
          st.guessed = [];
          st.wrongCount = 0;
          st.phase = 'playing';
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'SET_CUSTOM' && !st.gameOver) {
          const targetLang = msg.lang === 'he' ? 'he' : (st.lang || 'en');
          let cleanWord = '';
          if (targetLang === 'he') {
            cleanWord = cleanHebrewInput(msg.word);
          } else {
            cleanWord = String(msg.word || '')
              .toUpperCase()
              .replace(/[^A-Z]/g, '')
              .slice(0, 12);
          }
          if (cleanWord.length < 2) return;
          const cleanEmoji = String(msg.emoji || '❓').slice(0, 6);
          const cleanHint = String(msg.hint || (targetLang === 'he' ? 'מילה סודית!' : 'Custom secret word!')).trim().slice(0, 60);
          st.lang = targetLang;
          st.secretWord = cleanWord;
          st.emoji = cleanEmoji;
          st.hint = cleanHint;
          st.guessed = [];
          st.wrongCount = 0;
          st.phase = 'playing';
          st.setter = p;
          st.guesser = p === 1 ? 2 : 1;
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'NEW_RANDOM') {
          const curLang = st.lang || 'en';
          const item = pickRandomHangmanWord(curLang);
          const nextGuesser = st.guesser === 1 ? 2 : 1;
          st.secretWord = item.word;
          st.emoji = item.emoji;
          st.hint = item.hint;
          st.guessed = [];
          st.wrongCount = 0;
          st.phase = 'playing';
          st.setter = nextGuesser === 1 ? 2 : 1;
          st.guesser = nextGuesser;
          st.roundStarter = nextGuesser;
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'GUESS') {
          if (st.gameOver || st.phase !== 'playing') return;
          if (p !== st.guesser) return;
          const curLang = st.lang || 'en';
          const rawLetter = String(msg.letter || '');

          if (curLang === 'he') {
            if (!/^[א-ת]$/.test(rawLetter)) return;
            const variants = expandHebrewGuess(rawLetter);
            if (variants.some((v) => st.guessed.includes(v))) return;
            st.guessed.push(rawLetter);
            const matchedInWord = st.secretWord.split('').some((ch) => variants.includes(ch));
            if (!matchedInWord) {
              st.wrongCount++;
            }
            const allRevealed = st.secretWord.split('').every((ch) => isHebrewLetterRevealed(ch, st.guessed));
            if (allRevealed) {
              st.gameOver = true;
              st.winner = st.guesser;
              room.scores.hangman[st.guesser]++;
            } else if (st.wrongCount >= st.maxWrong) {
              st.gameOver = true;
              st.winner = st.setter;
              room.scores.hangman[st.setter]++;
            }
          } else {
            const letter = rawLetter.toUpperCase();
            if (!/^[A-Z]$/.test(letter)) return;
            if (st.guessed.includes(letter)) return;
            st.guessed.push(letter);
            if (!st.secretWord.includes(letter)) {
              st.wrongCount++;
            }
            const allRevealed = st.secretWord.split('').every((ch) => st.guessed.includes(ch));
            if (allRevealed) {
              st.gameOver = true;
              st.winner = st.guesser;
              room.scores.hangman[st.guesser]++;
            } else if (st.wrongCount >= st.maxWrong) {
              st.gameOver = true;
              st.winner = st.setter;
              room.scores.hangman[st.setter]++;
            }
          }
          broadcastState(room);
          return;
        }
      }

      if (room.gameType === 'checkers') {
        if (st.gameOver || p !== st.currentTurn) return;
        const move = validateFreeCheckerMove(
          st.board,
          p,
          Number(msg.fromR),
          Number(msg.fromC),
          Number(msg.toR),
          Number(msg.toC)
        );
        if (!move) return;

        let piece = st.board[move.fromR][move.fromC];
        st.board[move.fromR][move.fromC] = 0;
        if (move.capR !== undefined) {
          st.board[move.capR][move.capC] = 0;
        }
        if (piece === 1 && move.toR === 0) piece = 3;
        else if (piece === 2 && move.toR === 7) piece = 4;

        st.board[move.toR][move.toC] = piece;
        st.lastMove = { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC };

        const opp = p === 1 ? 2 : 1;
        if (countCheckerPieces(st.board, opp) === 0) {
          st.gameOver = true;
          st.winner = p;
          room.scores.checkers[p]++;
        } else {
          st.currentTurn = opp;
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'drawing') {
        if (msg.action === 'SWITCH_LANG') {
          const nextLang = msg.lang === 'he' ? 'he' : 'en';
          const prompt = pickRandomPictionaryPrompt(nextLang);
          st.lang = nextLang;
          st.secretWord = prompt.word;
          st.emoji = prompt.emoji;
          st.hint = prompt.hint;
          st.strokes = [];
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'STROKE') {
          if (st.gameOver || p !== st.drawer) return;
          if (!Array.isArray(st.strokes)) st.strokes = [];
          if (st.strokes.length > 600) st.strokes.shift();
          st.strokes.push({
            color: String(msg.color || '#102a43').slice(0, 12),
            size: Math.max(2, Math.min(18, Number(msg.size) || 5)),
            x1: Number(msg.x1),
            y1: Number(msg.y1),
            x2: Number(msg.x2),
            y2: Number(msg.y2)
          });
          broadcastState(room);
          return;
        }

        if (msg.action === 'CLEAR') {
          if (p !== st.drawer) return;
          st.strokes = [];
          broadcastState(room);
          return;
        }

        if (msg.action === 'GUESS_WORD') {
          if (st.gameOver || p !== st.guesser) return;
          const curLang = st.lang || 'en';
          const cleanGuess = curLang === 'he'
            ? cleanHebrewInput(msg.guess)
            : String(msg.guess || '').toUpperCase().replace(/[^A-Z\s]/g, '').trim();
          const targetClean = curLang === 'he'
            ? cleanHebrewInput(st.secretWord)
            : st.secretWord.toUpperCase().replace(/[^A-Z\s]/g, '').trim();

          if (!cleanGuess) return;
          if (cleanGuess === targetClean) {
            st.gameOver = true;
            st.winner = st.guesser;
            room.scores.drawing[st.guesser]++;
          }
          broadcastState(room);
          return;
        }

        if (msg.action === 'NEW_PROMPT') {
          const curLang = st.lang || 'en';
          const nextDrawer = st.drawer === 1 ? 2 : 1;
          const prompt = pickRandomPictionaryPrompt(curLang);
          st.drawer = nextDrawer;
          st.guesser = nextDrawer === 1 ? 2 : 1;
          st.roundStarter = nextDrawer;
          st.secretWord = prompt.word;
          st.emoji = prompt.emoji;
          st.hint = prompt.hint;
          st.strokes = [];
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }
      }

      if (room.gameType === 'spotdiff') {
        if (st.gameOver) return;
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= 9) return;
        if (st.found.some((f) => f.idx === idx)) return;
        if (st.diffIndices.includes(idx)) {
          st.found.push({ idx, byPlayer: p });
          if (st.found.length >= st.diffIndices.length) {
            st.gameOver = true;
            const c1 = st.found.filter((f) => f.byPlayer === 1).length;
            const c2 = st.found.filter((f) => f.byPlayer === 2).length;
            st.winner = c1 >= c2 ? 1 : 2;
            room.scores.spotdiff[st.winner]++;
          }
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'wordrace') {
        if (st.gameOver) return;
        if (msg.action === 'PICK_TILE') {
          const tileId = Number(msg.tileId);
          const tile = st.tiles.find((t) => t.id === tileId);
          if (!tile || tile.used) return;
          tile.used = true;
          st.pickedIndices.push(tileId);
          const currentWord = st.pickedIndices.map((id) => st.tiles.find((t) => t.id === id).letter).join('');
          if (currentWord === st.secretWord) {
            st.gameOver = true;
            st.winner = p;
            room.scores.wordrace[p]++;
            st.lastStatus = `🏆 ${p === 1 ? room.p1Name : room.p2Name} spelled "${st.secretWord}"!`;
          } else if (currentWord.length >= st.secretWord.length) {
            st.lastStatus = '❌ לא בדיוק — נקו ונסו שוב!';
          } else {
            st.lastStatus = `אותיות שנבחרו: ${currentWord}`;
          }
          broadcastState(room);
          return;
        }
        if (msg.action === 'CLEAR_TILES') {
          st.tiles.forEach((t) => { t.used = false; });
          st.pickedIndices = [];
          st.lastStatus = 'נוקה! בחרו אותיות מחדש';
          broadcastState(room);
          return;
        }
        if (msg.action === 'NEXT_WORD') {
          const nextStarter = st.roundStarter === 1 ? 2 : 1;
          room.state = createWordraceHeState(nextStarter);
          broadcastState(room);
          return;
        }
      }
    }
  });

  ws.on('close', () => {
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    if (ws.playerNum === 1) {
      clearMemoryTimer(room);
      sendJSON(room.p2, { type: 'PEER_LEFT', message: `${room.p1Name} left the game room.` });
      rooms.delete(ws.roomCode);
    } else if (ws.playerNum === 2) {
      clearMemoryTimer(room);
      room.p2 = null;
      sendJSON(room.p1, { type: 'PEER_LEFT', message: `${room.p2Name} disconnected.` });
    }
  });
});

setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

server.listen(PORT, () => {
  console.log(`סבא & אני 9-in-1 Game Arcade running on http://localhost:${PORT}`);
});
