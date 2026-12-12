# Maydonim

Futbol maydonlarini soatbay band qilish sayti. Oddiy HTML, CSS va JavaScript, hech narsa o'rnatish shart emas.

## VS Code'da ishga tushirish
1. Papkani VS Code'da oching.
2. "Live Server" kengaytmasini o'rnating, `index.html` ustida o'ng tugma, "Open with Live Server".
   (Yoki `index.html` faylini to'g'ridan-to'g'ri brauzerda oching.)

## Sayt qanday ishlaydi
- Sayt ochilishi bilan maydonlar ro'yxati chiqadi, kirish shart emas.
- Mijoz "Buyurtma berish" ni bosganda ism va telefon so'raladi, akkaunt shu zahoti ochilib, buyurtma qabul qilinadi. Keyingi safar "Kirish" orqali ism va raqam bilan kiradi.
- Maydon egasi tepadagi "Maydon qo'shish" tugmasi orqali ariza yuboradi, admin tasdiqlagach maydon saytda chiqadi.

## Admin panel
Sahifa tepasidagi logotip belgisini ("Maydonim" yozuvining chap tomonidagi ikonka) bossangiz, parol so'raydi.
Parol `script.js` faylining boshida: `ADMIN_PASSWORD`. Uni o'zgartiring.

## Sozlamalar (`script.js` boshida)
- `FEE` : sayt xizmati, har 1 soat uchun (hozir 5000 so'm). Mijozga maydon narxi + FEE ko'rinadi.
- `SHOW_DEMO` : namuna maydonlarni ko'rsatish (`false` qilsangiz yashiriladi).
- `ADMIN_PASSWORD` : admin paroli.

## Muhim
- Ma'lumotlar (akkauntlar, arizalar, buyurtmalar) brauzerning localStorage'ida saqlanadi, ya'ni faqat shu brauzerda.
  Boshqa qurilmadagi mijoz va egalar bir-birini ko'rmaydi. Haqiqiy sayt uchun server va baza kerak bo'ladi.
- Admin paroli brauzer kodida turadi, shuning uchun u haqiqiy xavfsizlik emas. Haqiqiy saytda parol serverda tekshirilishi kerak.
