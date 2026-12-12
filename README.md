# पसिना · Pasina

![Today's duty card with the 8-hour shift and +2 overtime logged](docs/screenshot.png)

**विदेशको ड्युटी र ओभरटाइमको डायरी — तलब ठिक आयो कि आएन, आफैँ जाँच्नुहोस्।**
A duty and overtime diary for Nepalis working abroad. Check the payslip against your own record and show home what you earned.

## Who it's for

A Nepali worker in the Gulf or Malaysia (a scaffolder in Doha, say) who keeps OT hours in a notebook and has no clean record to show when overtime comes up short.

## The daily loop

1. Open the app. Today's card is already on screen.
2. Tap **"८ घण्टा ड्युटी"**. It saves straight away.
3. Tap an OT chip: **+१ / +२ / +३**, or **अरू** for any other number (half hours work too).
4. Press and hold a day, or use its **⋯** button, to mark it as weekly off, public holiday, leave or sick.

At month end, open **हिसाब** (Pay) to see:

- **कमाइ हुनुपर्ने**: what the contract says you should have earned
- **तलबपर्चामा आयो**: what the payslip shows
- **फरक**: the difference between the two

Two cards can be shared as pictures or as text:

- **For the supervisor:** a day-by-day table. It defaults to English.
- **For the family:** the rupee amount at the rate you typed.

| Pay screen | Family card |
|---|---|
| ![Month pay with payslip difference](docs/pay.png) | ![Family card in rupees](docs/family-card.png) |

## Install on your phone

On Android Chrome, open the site, tap **⋮ → Add to Home screen** (or **Install app**), then open it from the icon. After the first visit it works with no internet.

## How it works

- Every figure comes from **your own contract**: currency, basic pay, the hourly rate (basic ÷ hours, or a direct rate) and the OT multipliers. The multipliers start empty, with the hint *करारपत्र हेर्नुहोस्*.
- The app ships no labour-law figures and no exchange rates. Rupee amounts use only the rate you type.
- Money is stored as integer paisa. Each OT bucket is priced as an exact fraction and rounded once, half up.
- Every AD day also shows its Bikram Sambat date (via `nepali-date-converter` 3.4.2).
- This is **your record against your contract, not a legal calculation**. Every card says so.

## Privacy

All data stays on your phone in IndexedDB. Nothing is sent to any server. Use **सेटिङ → ब्याकअप** to save a JSON file or copy a text code (with a QR when it is small enough) so a lost phone doesn't mean a lost record.

## Develop

```sh
npm ci
npm test          # Vitest: pay maths, rounding, month totals, BS dates, i18n parity, backup
npm run build
npm run smoke     # Chrome 390×844: contract → 8+2 h → expected pay → offline reload
```

MIT licensed.
