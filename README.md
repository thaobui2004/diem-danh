# Điểm danh: QR attendance for neighbourhood meetings

A simple attendance website for Vietnamese neighbourhood Party cell meetings. Members scan a QR code, tap their name, and they are checked in. No app, no account.

**[Try it as a guest](https://thaobui2004.github.io/diem-danh/dung-thu.html)**: no account needed. The demo uses made-up data and never touches real records. Scan its QR code with your phone and watch the count go up on your computer.

Live site: [https://thaobui2004.github.io/diem-danh/](https://thaobui2004.github.io/diem-danh/dung-thu.html)

![Three phone screens: pick your name, confirm, checked in](docs/images/check-in.png)

It replaces the paper sign-in sheet. Many of the people using it are older adults, so the check-in page has large text, large buttons, and one decision per screen. The interface is in Vietnamese.

## Features

**For members**
- Scan with the phone camera or Zalo, tap your name, press "Tôi có mặt" (I'm here).
- Search works with or without Vietnamese accents.
- The phone remembers your name for next time.
- Two people can share one phone.

**For organisers**
- One-off or weekly meetings, each with its own QR code to project or print.
- Live attendance count, plus manual check-in for people without a phone.
- Import members from Excel or CSV, with a preview before saving.
- Mark members as no longer attending, without losing their history.
- Excel reports by meeting, by member, and as a full attendance grid.

## Screenshots

All names shown are made up.

| Meetings | Live meeting |
|---|---|
| ![List of meetings with the current one highlighted](docs/images/meetings.png) | ![Meeting page with 13 of 18 members present](docs/images/live-meeting.png) |
| **QR code on the big screen** | **Reports** |
| ![Full-screen QR code with a live count](docs/images/qr-screen.png) | ![Attendance report with totals and a table of meetings](docs/images/reports.png) |

## How it works

```
Browser  →  Static site (GitHub Pages)
         →  JSON API (Google Apps Script)  →  Private Google Sheet
```

The site is plain HTML, CSS and JavaScript with no build step. Both services are free to use, and there is no server to maintain.

A QR code works from 30 minutes before a meeting until the organiser ends it, or 4 hours after the start time at the latest.

## Set up your own

1. Create a Google Sheet, open **Extensions > Apps Script**, and paste in [`apps-script/Code.gs`](apps-script/Code.gs).
2. Deploy it as a **Web app** that executes as **you** and is accessible to **Anyone**.
3. Reload the sheet and set the organiser username and password from the **Điểm danh** menu.
4. Put the web app URL (ending in `/exec`) in [`config.js`](config.js).
5. Push to GitHub and turn on **Settings > Pages** for the `main` branch.

Organisers sign in on the home page. Members reach the check-in page by scanning a QR code.

Detailed guides, in Vietnamese: [setup](HUONG-DAN-CAI-DAT.md), [everyday use](HUONG-DAN-SU-DUNG.md), [design notes](docs/THIET-KE.md).

## Privacy and security

- Member names and attendance stay in the owner's private Google Sheet, never in this repository.
- Only name, birth year and group are stored. No phone numbers, ID numbers or addresses.
- Every organiser action needs a username and password. The password is stored only as a salted hash. Ten wrong attempts lock that username for 10 minutes; other usernames are not affected.
- The guest demo talks to its own Apps Script project, which has no spreadsheet. Each visitor gets a private room of made-up data that is deleted after 6 hours.
- The API URL in `config.js` is public by design. It gives no access to the data without the organiser account or a meeting's QR code.
- Anyone holding a meeting's QR code can see the member names while check-in is open, and could check in for someone else. Organisers should compare the count with the room.

## Development

Requires Node.js 20 or later. The local server uses made-up, in-memory data and never contacts Google.

```bash
node tests/may-chu-thu.js        # http://localhost:8080, any username, password: mat-khau-thu
node --test tests/*.test.js      # API and import tests
node tests/tao-dung-thu.js       # rebuild DungThu.gs after editing Code.gs
node tests/danh-phien-ban.js     # refresh asset versions after editing assets/ or config.js
node tests/trinh-duyet.js        # full browser test, requires Playwright
```

| Path | Purpose |
|---|---|
| `diem-danh.html`, `assets/diem-danh.js` | Member check-in page |
| `index.html`, `assets/quan-ly.js` | Sign-in and organiser dashboard |
| `dung-thu.html`, `assets/dung-thu.js` | Guest demo pages |
| `apps-script/DungThu.gs` | Demo server, generated from `Code.gs` |
| `assets/danh-sach.js`, `assets/excel.js` | Member import and Excel reports |
| `apps-script/Code.gs` | API and data storage |

## Credits

[ExcelJS](https://github.com/exceljs/exceljs) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) and [Noto Serif Display](https://github.com/notofonts/latin-greek-cyrillic) (SIL OFL 1.1).
