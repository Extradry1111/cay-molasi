// Что и когда напоминать. Чистые функции, чтобы их было легко проверить.
// Время фиксированное: оно же записано в vercel.json (schedules), менять надо в обоих местах.
// Так выходит 3 запуска в день: лимит бесплатного Vercel, 5000 в месяц, почти весь отдан «Режиму».
export const TZ = "Europe/Istanbul";
export const TIMES = ["08:00", "12:30", "19:30"];
const at = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

/** Номер напоминания 1, 2 или 3, либо 0: сейчас не время или урок на сегодня уже сделан. */
export function slot(rec, now) {
  if (rec.done >= now.date) return 0;
  const t = TIMES;
  for (let i = t.length - 1; i >= 0; i--) if (now.min >= at(t[i]) && now.min < at(t[i]) + 120) return i + 1;
  return 0;
}

export function message(rec, n) {
  const theme = rec.theme || "повторение";
  if (n === 2) return { title: "Чай ещё горячий", body: `Сегодняшний урок ждёт: ${theme}. Минут на 7-10.` };
  if (n === 3) return { title: "Вечерний чай?", body: rec.streak > 1 ? `Урок ещё не сделан, а у тебя уже ${rec.streak} дн. подряд. Успеешь до ночи.` : "Урок на сегодня ещё не сделан. Десять минут, и день засчитан." };
  return { title: "Günaydın! Çay hazır", body: rec.idiom && rec.idiom.length < 45 ? `«${rec.idiom}»: знаешь, что это значит? Ответ в сегодняшнем уроке.` : `Сегодня: ${theme}. Минут на 7-10.` };
}
