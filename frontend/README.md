# SNIP -- URL Shortener

SNIP is a full-stack URL shortener application. It converts long URLs
into compact links that are easier to share. Users can register or log
in, create short links, and manage their links from a dashboard.

## 1. How the Application Works

### Creating a short URL

1.  The user enters a valid long URL in the dashboard.
2.  The React frontend sends the URL to the Express backend through an
    API request.
3.  The backend validates the input.
4.  The backend generates a unique short ID for the URL.
5.  The original URL and short ID are saved in MongoDB.
6.  The backend returns the generated short link to the frontend.
7.  The user can copy and share that link.

### Opening a short URL

1.  Someone opens the generated short link in a browser.
2.  The request reaches the Express backend.
3.  The backend searches MongoDB for the matching short ID.
4.  If the record exists, the backend redirects the browser to the
    original URL.
5.  If the short ID does not exist, the application returns an
    appropriate error response.

### Authentication

1.  A user registers or logs in through the frontend.
2.  The backend validates the submitted details.
3.  Passwords are stored securely as hashes, not as plain text.
4.  After successful authentication, the backend establishes an
    authenticated session using the application's authentication
    mechanism.
5.  Protected backend routes check authentication before allowing access
    to user-specific features.

### Password reset

1.  The user requests a password reset using their registered email
    address.
2.  The backend creates a time-limited reset token and sends a reset
    link by email.
3.  The user opens the link and submits a new password.
4.  The backend verifies the token and updates the password securely.
5.  The user can then log in with the new password.

## 2. Features

-   User registration and login
-   Protected user dashboard
-   Generate short URLs from valid long URLs
-   Redirect short URLs to their original destinations
-   View and manage shortened URLs
-   Forgot-password and password-reset flow through email
-   Input validation and error handling

## 3. Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React                   Builds the user
                                                  interface

  Routing                 React Router            Handles navigation
                                                  between pages

  Backend                 Node.js                 Runs server-side
                                                  JavaScript

  API framework           Express.js              Defines API routes and
                                                  middleware

  Database                MongoDB                 Stores users and URL
                                                  records

  ODM                     Mongoose                Defines schemas and
                                                  interacts with MongoDB

  Authentication          Project authentication  Protects private routes
                          middleware              

  Email                   SMTP                    Sends password-reset
                                                  emails
  -----------------------------------------------------------------------

## 4. Application Architecture

The application follows a frontend--backend architecture:

-   **React frontend:** Displays pages, collects user input, and
    communicates with the backend.
-   **Express backend:** Exposes API endpoints, validates requests,
    applies authentication, and runs application logic.
-   **MongoDB:** Persists user information and original/short URL
    mappings.
-   **Email service:** Delivers password-reset links.

Typical request flow:

`Browser → React frontend → Express API → MongoDB`

For a short-link visit:

`Browser → Express redirect route → MongoDB lookup → Original URL`

## 5. Project Structure

The project is divided into frontend and backend parts.

### Backend

-   `models/` -- Mongoose schemas for database records
-   `routes/` -- Express route definitions
-   `controller/` -- Request-handling and application logic
-   `middleware/` -- Authentication and error-handling middleware
-   `utils/` -- Reusable helper functions
-   `db/` -- Database connection configuration
-   `index.js` -- Backend application entry point

### Frontend

-   `src/` -- React application source
-   `components/` -- Reusable UI components
-   `pages/` -- Application pages
-   `context/` -- Shared application state, where used
-   `lib/` -- Shared utilities and API configuration

*Exact filenames and folders may vary with the repository's current
structure.*

## 6. Run Locally

### Prerequisites

-   Node.js and npm
-   MongoDB database (local or MongoDB Atlas)
-   Git

### Clone the repository

``` bash
git clone https://github.com/prashantDev02/SNIP-UrlShortener-application.git
cd SNIP-UrlShortener-application
```

### Install dependencies

Run `npm install` inside each application directory that contains a
`package.json` file (frontend and backend).

### Configure environment variables

Create the backend `.env` file and provide the values required by the
project. Typical configuration includes:

``` env
PORT=your_port
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=your_frontend_url
```

Also configure the SMTP credentials and any other variables used by the
backend. The names above are examples: use the exact names referenced in
your source code.

For the frontend, configure the API base URL using the
environment-variable name expected by its API client (for example, a
`VITE_`-prefixed variable if the project uses Vite).

Never commit `.env` files, passwords, API keys, database credentials, or
other secrets.

### Start the application

Start the backend and frontend in separate terminals using the scripts
defined in their respective `package.json` files. For example, if the
scripts are configured for these commands:

``` bash
# Backend
npm start

# Frontend
npm run dev
```

Open the local frontend address printed by the development server.

## 7. Production Deployment Notes

-   Deploy the frontend and backend to hosting services that support
    them.
-   Use a production MongoDB connection string.
-   Set production environment variables in the hosting provider's
    dashboard.
-   Set the frontend API base URL to the deployed backend URL.
-   Configure CORS to allow the deployed frontend origin.
-   Configure cookie settings correctly for the production domain and
    HTTPS, if authentication uses cookies.
-   Configure the SMTP service and ensure password-reset links point to
    the deployed frontend.
-   Keep secrets out of source control.



## 8. Author

Prashant Kumar
