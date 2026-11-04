# User guide

This guide walks through each app: what it is for, how to use it day to day, and what to do when something looks wrong. For setup, see the [README](../README.md#quick-start).

## Getting started

1. Start the server: run `npm start` in the project folder, or on Windows double-click **Start Apps.bat**.
2. Open <http://localhost:3000>. Pick an app from the launcher.
3. Each app opens with realistic sample data, so every screen has something to look at. Change or delete anything you like.

**The status badge.** Each app shows a badge at the bottom of its sidebar:

| Badge | Meaning |
| ----- | ------- |
| Saving… | A change is on its way to the server |
| All changes saved | The server has your latest change |
| Changes not saved | The server rejected a change or cannot be reached. The message says why. Fix the problem and try again |
| Saved on the local server | The app loaded from the server and has made no changes yet |
| Stored in this browser | The app is not connected to a server, so your data stays in this browser |

**Restoring the sample data.** Every app has **Settings → Restore demo data**. It replaces the app's data on the server with the sample data.

**Installing an app.** In Chrome or Edge, open an app while the server is running and use the install icon in the address bar. The installed app opens in its own window. If the server is stopped, the app still opens, but it switches to **Stored in this browser**. That data is kept separately from the server's data and is not copied back to it.

---

## Pulse CRM: sales pipeline

**Who it is for:** a small sales team that tracks contacts, deals and revenue.

**Dashboard.** Four headline numbers: contacts, open deals, won revenue and conversion rate. Below them, revenue by month, the most recent activity across the team, the weighted pipeline by stage and the largest open deals.

**Contacts.**
- Filter by status (All, Customers, Prospects, Leads) and by owner.
- **Add contact** creates one. Required: the name. Email is checked for format.
- Click a name to open the contact. There you can read their deals, add a note, and see the timeline.
- The edit and delete buttons on each row act on that contact. Deleting a contact keeps its deals, unlinked.

**Pipeline.**
- Each column is a stage: New Leads, Qualified, Proposal, Negotiation, Closed Won, Lost.
- Drag a deal card to another column to move it. The change is recorded in the activity log, and the deal's probability changes the weighted forecast.
- Click a card to edit it, including its value, owner, contact and expected close date.

**Reports.** Pipeline created against revenue won over the last twelve months, the stage funnel, and each owner's open deals, wins, losses and win rate.

**Tips.**
- Moving a deal to Won or Lost sets its closing date automatically. A closed deal needs a closing date, so the server checks this for you.
- The search box at the top filters contacts and the pipeline at the same time.

---

## DocPilot: read documents and ask questions

**Who it is for:** anyone who needs answers from long reports, contracts or notes without rereading them.

**Add a document.** On the dashboard, drop a PDF, TXT, Markdown, CSV or JSON file onto the upload area, or click it to browse. The file's text is extracted and split into passages, each tied to its page or section. The file itself is not kept, only its text.

**Ask a question.**
1. Open **Ask & read**. Choose the document on the left.
2. Type a question in the box at the bottom right, and press Enter.
3. The answer lists the most relevant passages. Each one is a citation: click it to jump to its place in the document, where it briefly highlights.

Three quick prompts sit above the question box: **Summarize** (the most informative passages), **Dates & numbers** (passages with figures) and **Conclusions** (passages that read like findings or recommendations).

**Scope.** "This doc" searches only the document on screen. "All docs" searches every document in the library.

**Claude answers (optional).** Open **Settings**, paste your Claude API key, and save. Answers are then written by Claude from the same passages, with numbered citations that link to the source. The key stays in your browser; the passages are sent to Anthropic only when you ask a question. Remove the key at any time with **Remove key**.

**Limits.** Scanned PDFs without a text layer cannot be read; run them through OCR first. A document may hold up to 8 million characters of text.

---

## Inventix: products, warehouses and orders

**Who it is for:** a small business that holds stock in several warehouse zones and ships orders.

**Dashboard.** Revenue, products sold and returned, inventory value, the operational chart (income against stock purchases), best sellers, products that are running out of stock, and how full each warehouse zone is.

**Products.**
- Filter by stock state (All, Low stock, Out of stock) and by category.
- **Add product** creates one. Each product has a SKU, which must be unique.
- **+** on a row records a stock purchase. Enter the units received and the unit cost; the stock goes up and the purchase counts as an expense.

**Orders.**
- **New order** takes a customer name, a date and one or more items. The total updates as you add items.
- Orders that are pending, shipped or delivered hold their stock. If there is not enough stock for an item, the order is refused and tells you how much is available.
- Change an order's status to **Returned** or **Cancelled** to put its stock back. Changing it back to an active status takes the stock out again.
- Filter the list by status. Click a row to open the order.

**Warehouses.** Each zone shows its capacity, how full it is, and the products stored there. Add, edit or delete zones. Deleting a zone leaves its products unassigned, rather than deleting them.

**Tips.**
- The sidebar shows how many products need restocking. Those products appear on the dashboard with an **Add stock** button.
- You cannot set stock below zero. The server rejects it, so an unexpected negative number never reaches your data.

---

## Hireboard: job applications

**Who it is for:** anyone running a job search across many companies.

**Board.** One column per stage: New, Applied, Interview, Accepted, Archived.
- Drag a card to another column to change its status. Moving a card out of New sets its application date.
- Each card shows the next interview, any follow-up due, and how long ago you applied.
- **Done** and **Snooze 3 days** on a card deal with a follow-up without opening it.
- The filter buttons show only **Follow-ups due** or **Upcoming interviews**.
- Press **N** to add an application from anywhere in the app.

**Application details.** Click a card or a row to open it.
- **Status:** change it from the menu. The change is logged.
- **Follow-up:** set a date, mark it done, or snooze it. Add it to Google Calendar with one click.
- **Contact:** the recruiter or hiring manager, with email and phone buttons.
- **Interviews:** log each one with date, time, type, interviewer and notes. Mark it done when it happens. Add any upcoming one to Google Calendar.
- **Activity:** a timeline of everything that happened, plus space to add your own notes.

**Insights.** Applications sent, response rate, interview rate and the average number of days until the first interview. Also: applications per week, where applications sit, which sources brought interviews, the next follow-ups, and the next interviews.

**Calendar.** Under **Settings → Calendar**, download one `.ics` file with every open follow-up and upcoming interview. Import it into Google Calendar, Outlook or Apple Calendar.

**Reminders.** Under **Settings → Reminders**, turn on browser notifications. You are notified when a follow-up is due or an interview is within two days. Reminders are checked while the app is open, every 30 minutes, and each reminder is shown once per day.

**Backup.** Export a JSON backup from **Settings** and import it later to restore everything. Export a CSV for a spreadsheet.

---

## Ledgerly: personal finance

**Who it is for:** someone who wants to see where the money goes and whether the budgets hold.

**Dashboard.** Total income, total expenses, net balance and the number of transactions, for the period you choose: last 30 days, 3 months, 6 months, 12 months or all time. Also a cash-flow chart, a breakdown of spending by category, the recent transactions, and the advisor.

**Advisor.** Four quick questions:
- **Analyze spending trends:** this month against last month, with the biggest rises and falls.
- **Calculate runway:** how many months your cash would cover at your recent spending.
- **Get cost-saving suggestions:** the largest discretionary categories, and what a 15% cut would save.
- **Generate financial report:** a summary of the selected period.

These run on your device. With a Claude key (see **Settings**), you can also type your own question.

**Transactions.**
- Add an income or expense with a description, category, amount, account, date and status. A pending transaction does not change account balances until it is completed.
- Filter by type and by account. Search by description or category.
- Export all transactions as CSV.

**Accounts.** Checking, savings, cash, credit card or investment accounts, each with an opening balance. Balances update as transactions are completed. A card with a negative balance shows what you owe. An account with transactions cannot be deleted; move or delete its transactions first.

**Budgets.** Set a monthly limit for each expense category. The bar turns amber at 80% and red when you go over.

---

## Troubleshooting

| Problem | What to do |
| ------- | ---------- |
| The badge says **Stored in this browser** | The app could not reach the server. Start it with `npm start` and reload the page. Your data in the browser is separate from the server's data |
| **Changes not saved** with a message | The server rejected the change. The message names the field and the rule, for example a stock count below zero. Correct it and try again |
| A page is blank or a button does nothing | Reload the page. If it persists, check the server window for an error line |
| I want the sample data back | **Settings → Restore demo data** in the app |
| I want to start from nothing | Stop the server, delete the `data` folder in the project, and start the server again |
| Notifications do not appear | Allow notifications for `localhost` in the browser's site settings, then turn reminders on again in Settings |
| Claude answers are not used | Check the key in **Settings** and that the mode line reads "Answers by Claude" |

Where the data lives: the server stores each app's data as a JSON file in `data/` (or the folder named by `DATA_DIR`). Nothing is sent anywhere else, except the passages you ask Claude about, when you have added a key.
