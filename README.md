# पसिना · Pasina

![Today's duty card with the 8-hour shift and +2 overtime logged](docs/screenshot.png)

**विदेशको ड्युटी र ओभरटाइमको डायरी — तलब ठिक आयो कि आएन, आफैँ जाँच्नुहोस्।**
A duty and overtime diary for Nepalis working abroad. Check the payslip against your own record and show home what you earned.

## Who it's for

A Nepali worker in the Gulf or Malaysia (a scaffolder in Doha, say) who keeps OT hours in a notebook and has no clean record to show when overtime comes up short.

## The daily loop

1. Open the app. Today's card is already on screen.
2. Tap **"८ घण्टा ड्युटी"**. It saves straight away.
3. Tap an OT chip: **+१ / +२ / +३ / +४** (a 12-hour day is 8 + 4), or **अरू** for any other number (half hours work too).
4. Press and hold a day, or use its **⋯** button, to mark it as weekly off, public holiday, absent or sick. A night shift is noted on the day it started; **हिजोको ड्युटी टिप्ने** jumps to yesterday.
5. **गुरुपलाई पठाउनुहोस्** shares the day with the gang as a short link and QR. A mate opens it (or scans it with the phone's own camera), sees "१२ डिसेम्बर: ड्युटी ८, ओटी २ — आफ्नो डायरीमा टिप्ने?" and taps टिप्नुहोस्. If his diary already has a different entry for that day, both are shown before anything changes.

At month end, open **हिसाब** (Pay) to see:

- **आउनुपर्ने तलब**: what the agreement says you should have earned (gross)
- **पे-स्लिपमा जम्मा कति छ?**: the payslip total before deductions
- **फरक**: the difference, with a reminder to check deductions and absences first
- Optional: food/advance/other deductions and the net in hand, compared against expected minus those deductions

Two cards can be shared as pictures or as text:

- **For the supervisor:** name, company ID, date prepared, the full breakdown (basic + allowance + each OT bucket) and a day-by-day table. It defaults to English.
- **For the family:** the rupee amount at the rate you typed.

| Pay screen | Supervisor card | Family card | Mate's confirm |
|---|---|---|---|
| ![Month pay with payslip difference](docs/pay.png) | ![Supervisor card with breakdown](docs/supervisor-card.png) | ![Family card in rupees](docs/family-card.png) | ![Confirming a day shared by a mate](docs/camp-confirm.png) |

## Install on your phone

On Android Chrome, open the site, tap **⋮ → Add to Home screen** (or **Install app**), then open it from the icon. After the first visit it works with no internet.

## How it works

- Every figure comes from **your own contract**: currency, basic pay, the hourly rate (basic ÷ hours, or a direct rate) and the OT multipliers. The multipliers start empty, with the hint *करारपत्र हेर्नुहोस्*.
- The app ships no labour-law figures and no exchange rates. Rupee amounts use only the rate you type.
- Money is stored as integer paisa. Each OT bucket is priced as an exact fraction and rounded once, half up; the printed formula, e.g. `38.5 घण्टा × (QAR 1,000 ÷ 240) × 1.25`, reproduces the printed amount.
- Every AD day also shows its Bikram Sambat date (via `nepali-date-converter` 3.4.2).
- This is **your record against your contract, not a legal calculation**. Every card says so.

## Privacy

All data stays on your phone in IndexedDB. Nothing is sent to any server. An optional 4-digit PIN (stored only as a salted hash) hides the pay and money-sent screens from room-mates and locks again whenever the app goes to the background. Use **सेटिङ → ब्याकअप** to save a JSON file or copy a text code (with a QR when it is small enough) so a lost phone doesn't mean a lost record.

## Develop

```sh
npm ci
npm test          # Vitest: pay maths, rounding, month totals, BS dates, i18n parity, backup
npm run build
npm run smoke     # Chrome 390×844: contract → 8+2 h → expected pay → camp link in a 2nd profile → offline reload
VIEWPORT=360x800 NO_SHOTS=1 npm run smoke
```

MIT licensed.
