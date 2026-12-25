# PulseCheck – Website Uptime Monitoring

PulseCheck is a website monitoring application that helps users keep track of whether their websites are working properly. It checks website availability, records response times, and maintains a history of previous checks.

I built this project to understand how website monitoring works in practice, including backend scheduling, API development, database operations, and displaying monitoring data through a React dashboard.

## 🚀 Live Demo

- **Live Application:** [PulseCheck](https://pulse-check-rosy.vercel.app/)
- **Backend API:** [Render API](https://pulse-check-backend-4o8i.onrender.com/health)
- **GitHub Repository:** [PulseCheck Source Code](https://github.com/shrutigadhe/pulse-check)

### Deployment Architecture

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

## Features

- **Website Management:** Add, edit, view, and archive websites.
- **Website Health Checks:** Check whether a website is online or offline.
- **Automatic Monitoring:** Automatically checks registered websites every five minutes.
- **Manual Checks:** Run a check whenever needed using the Ping option.
- **Monitoring History:** View previous checks with their status, HTTP status code, response time, and timestamp.
- **Response Time Analytics:** View response-time trends over 24 hours, 7 days, or 30 days.
- **Dashboard Overview:** See the total number of monitored websites and their current status.
- **Archive Support:** Archive websites without permanently deleting their monitoring history.

## Technologies Used

**Frontend**
- React.js
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- Mongoose
- node-cron

**Database**
- MongoDB Atlas

**Development Tools**
- Visual Studio Code
- Git and GitHub
- Code0 AI coding assistant

## How It Works

1. A user adds a website through the React dashboard.
2. The frontend sends a request to the Express backend.
3. The backend validates the website URL and stores the monitor in MongoDB.
4. The monitoring service checks the website and records its availability and response time.
5. A scheduled task runs every five minutes to check active websites automatically.
6. Each check is stored in the monitoring history collection.
7. The dashboard retrieves this information through API endpoints and displays the latest status, history, and response-time analytics.

## Screenshots

Screenshots of the deployed application:

### Dashboard

![PulseCheck Dashboard](screenshots/Dashboard.png)

### Monitoring History

![Monitoring History](screenshots/History.png)

### Response Time Analytics

![Response Time Analytics](screenshots/response-time.png)

### Add Monitor

![Add Monitor](screenshots/add-monitor.png)

## Project Structure

```text
pulse-check/
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── schedulers/
│   ├── services/
│   ├── tests/
│   └── server.js
│
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── apiConfig.js
│       └── ResponseTimeChart.jsx
│
├── screenshots/
├── .gitignore
└── README.md
```

## Running the Project Locally

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or a MongoDB connection string

### 1. Clone the repository

```bash
git clone https://github.com/shrutigadhe/pulse-check.git
cd pulse-check
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Start the backend:

```bash
npm run dev
```

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api/monitors
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Testing

Backend tests are available in the `backend/tests` directory.

Run them using:

```bash
npm --prefix backend test
```

The project also uses Node.js syntax checks and frontend linting/build commands during development.

## Development Experience – Code0 AI Assistance

I used Code0 as an AI coding assistant during development. It helped me understand implementation approaches, plan features, review existing code, and work through backend and frontend changes.

### Code0 Development Activities

#### 1. Automatic Website Monitoring

- **How Code0 helped:** Assisted in understanding how to implement scheduled website checks using `node-cron`.
- **Independent verification:** Reviewed the scheduler implementation and checked that website statuses and latest check information were updated.
- **Outcome:** Implemented automatic website monitoring at five-minute intervals.

#### 2. Monitoring History

- **How Code0 helped:** Helped explore the implementation of a separate database model for storing individual monitoring results.
- **Independent verification:** Checked API responses and verified that monitoring history was displayed in the application.
- **Outcome:** Added historical records containing status, HTTP status code, response time, and check timestamp.

#### 3. Archive Functionality

- **How Code0 helped:** Assisted in understanding how to archive monitors without deleting their historical records.
- **Independent verification:** Tested the archive workflow and checked that archived monitors were separated from active monitors.
- **Outcome:** Implemented archive functionality while retaining historical monitoring data.

#### 4. Response-Time Analytics

- **How Code0 helped:** Assisted with the backend API and React chart implementation for displaying response-time trends.
- **Independent verification:** Checked API data and tested the chart using available monitoring history.
- **Outcome:** Added response-time analytics with 24-hour, 7-day, and 30-day filters.

#### 5. Deployment Configuration

- **How Code0 helped:** Assisted in understanding environment variables and frontend-backend configuration for deployment.
- **Independent verification:** Tested the deployed frontend, backend API, and major application workflows.
- **Outcome:** Successfully deployed the frontend on Vercel, backend on Render, and database on MongoDB Atlas.

Code0 was used as a development assistant, not as a replacement for understanding or testing the implementation. I reviewed the suggestions and used manual testing, API checks, and available automated tests to validate the application.

## Known Limitations

The current version of PulseCheck has the following limitations:
- **Limited Test Coverage:** Automated tests cover the backend with a mocked database; frontend and database workflows are not covered by automated tests.
- **No User Authentication:** The application currently uses a shared dashboard. All visitors can view the same monitors.
- **No Personalized Dashboards:** Monitors are not associated with individual user accounts.
- **No Notification System:** The application does not currently send email or other alerts when a website goes down or recovers.
- **No Uptime Percentage Reports:** The application displays monitoring status and response-time trends but does not calculate comprehensive uptime reports.
- **Scheduler Scalability:** The current scheduled monitoring implementation is designed for a single backend instance. Running multiple instances may result in duplicate scheduled checks.
- **No Automatic History Cleanup:** Historical monitoring records are retained without an automatic cleanup policy.

These limitations are documented as possible areas for future development.

## Future Improvements

- User authentication and individual dashboards.
- Downtime and recovery notifications.
- Uptime percentage reports.
- Improved monitoring reliability for larger numbers of websites.

## Repository

[GitHub – PulseCheck](https://github.com/shrutigadhe/pulse-check)