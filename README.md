# Employee Leave Management

A simple local leave management system built with Node.js and browser `localStorage`.

Features

- Add employees with annual leave entitlement
- Submit leave requests from an employee view
- Track leave balances and leave history
- Admin can approve, reject, and delete requests
- Admin dashboard shows leave balances for all employees

Setup

1. Install dependencies:

```bash
npm install
```

2. Start the server:

```bash
npm start
```

3. Open the app in your browser:

```bash
http://localhost:3000
```

Notes

- The app frontend is served from `public/index.html`.
- All data is stored in browser `localStorage` under the key `employee_leave_app_data`.
