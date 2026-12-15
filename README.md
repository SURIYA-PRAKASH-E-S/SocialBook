# SocialBook

SocialBook is a full-stack social networking application built with React, Node.js, Express, and MongoDB. Users can create posts, discover and follow people, chat in real time, and receive activity notifications.

## Features

- Account signup and login with JWT authentication and bcrypt password hashing.
- Optional TOTP-based two-factor authentication with authenticator-app QR setup.
- Responsive home feed with text and image posts, pagination, likes, and comments.
- User profiles with editing, profile-picture uploads, profile details, and post galleries.
- Username search, follow/unfollow, and follower/following information.
- Real-time messaging with online presence and typing indicators using Socket.IO.
- Notifications for follows, likes, comments, and messages, including unread status.
- Responsive React Bootstrap interface with loading, empty, and error states.

## Screenshots

### Home Feed

![SocialBook home feed and create-post composer](screenshots/CreatePost_HomePage.png)

### Real-Time Messaging

![SocialBook messages page with Socket.IO chat](screenshots/Chatmessage_Socketio.png)

### Profile Security

![SocialBook profile page with two-factor authentication QR code](screenshots/2FA_Verification%28use_safeauth%2C..etc%29.png)

## Frontend

The frontend is a React single-page application in `frontend/app`.

- **React 19** and **React Router** handle the app and page routes.
- **React Bootstrap** and **Bootstrap** provide responsive layout and components, with custom styling in `src/index.css`.
- **Axios** sends API requests to the backend configured by `REACT_APP_BACKEND_URL`.
- **Socket.IO Client** provides real-time chat and notification updates.
- The **QRCode** package renders the authenticator QR code.
- The signed-in session is stored in browser `localStorage` as `userInfo`.

### Pages

| Route | Description |
|---|---|
| `/login` | Sign in with email, password, and an optional 2FA code |
| `/signup` | Create an account |
| `/` | Authenticated home feed and post composer |
| `/explore` | Search for users and follow/unfollow profiles |
| `/profile` | View and edit your profile, upload a picture, and configure 2FA |
| `/profile/:id` | View another user's profile and posts |
| `/messages` | Real-time conversations |
| `/notifications` | View activity and manage unread notifications |
| `/settings` | Profile and security shortcuts |
| `/about` | Project information |

## Backend

The backend is a Node.js and Express API in `backend`, backed by MongoDB and Mongoose.

- **Express 5** serves REST API routes and static profile/post uploads from `/uploads`.
- **Mongoose** defines the User, Post, Conversation, Message, and Notification data models.
- **JWT** bearer tokens protect authenticated routes and Socket.IO connections.
- **bcryptjs** hashes and verifies account passwords.
- **Speakeasy** generates and verifies TOTP codes for two-factor authentication.
- **Multer** handles image uploads.
- **Socket.IO** delivers real-time messages, presence, typing status, and notifications.
- **dotenv** loads local configuration from `backend/.env`.

The API listens on port `5000` by default. `PORT`, `HOST`, and `CORS_ORIGIN` can be set through the backend environment.

## API Overview

All routes below are relative to the backend origin. Routes marked **Yes** require a bearer JWT in the `Authorization` header.

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| `GET` | `/` | No | API health message |
| `POST` | `/api/auth/signup` | No | Register a user |
| `POST` | `/api/auth/login` | No | Log in and receive a JWT |
| `POST` | `/api/auth/enable-2fa` | Yes | Enable 2FA and return the authenticator setup URI |
| `GET` | `/api/users/profile` | Yes | Get the signed-in user's profile |
| `PUT` | `/api/users/profile` | Yes | Update the signed-in user's profile |
| `POST` | `/api/users/profile/upload` | Yes | Upload a profile picture |
| `GET` | `/api/users/search?keyword=...` | Yes | Search users by username |
| `GET` | `/api/users/:id/profile` | Yes | Get a public profile |
| `GET` | `/api/users/:id/followers` | Yes | List a user's followers |
| `GET` | `/api/users/:id/following` | Yes | List users they follow |
| `POST` | `/api/users/follow/:id` | Yes | Follow a user |
| `POST` | `/api/users/unfollow/:id` | Yes | Unfollow a user |
| `GET` | `/api/posts?page=1&limit=10` | Yes | Get a paginated feed |
| `POST` | `/api/posts` | Yes | Create a post, optionally with an image |
| `GET` | `/api/posts/:id` | Yes | Get a post |
| `PUT` | `/api/posts/:id` | Yes | Edit an owned post |
| `DELETE` | `/api/posts/:id` | Yes | Delete an owned post |
| `POST` | `/api/posts/:id/like` | Yes | Like or unlike a post |
| `POST` | `/api/posts/:id/comments` | Yes | Add a comment |
| `DELETE` | `/api/posts/:id/comments/:commentId` | Yes | Delete an owned comment |
| `GET` | `/api/messages/conversations` | Yes | List conversations |
| `POST` | `/api/messages/conversations/:userId` | Yes | Start or retrieve a conversation |
| `GET` | `/api/messages/conversations/:conversationId/messages` | Yes | Get conversation messages |
| `PUT` | `/api/messages/conversations/:conversationId/read` | Yes | Mark conversation messages as read |
| `GET` | `/api/notifications` | Yes | Get notifications and unread count |
| `PUT` | `/api/notifications/read-all` | Yes | Mark all notifications as read |
| `PUT` | `/api/notifications/:id/read` | Yes | Mark one notification as read |

### Socket.IO events

The client authenticates the socket connection with its JWT.

- Client to server: `message:send`, `typing`, `stop_typing`
- Server to client: `message:new`, `message:error`, `typing`, `presence:update`, `notification:new`

## Project Structure

```text
MajorProject2/
├── backend/
│   ├── config/          # MongoDB connection
│   ├── controller/      # Auth, user, post, message, notification handlers
│   ├── middleware/      # JWT authentication middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express API routes
│   ├── uploads/         # Uploaded images
│   ├── utils/           # JWT and 2FA helpers
│   └── server.js        # Express and Socket.IO entry point
├── frontend/
│   └── app/
│       ├── public/
│       └── src/
│           ├── components/
│           │   ├── Auth/       # Login and signup
│           │   ├── Layout/     # Shared page layout and footer
│           │   └── Pages/      # Feed, profiles, explore, chat, and other pages
│           ├── App.js          # Client routes
│           └── index.css       # Global styles and responsive UI
└── README.md
```

## Requirements

- Node.js and npm
- MongoDB, locally or through a MongoDB hosting provider

## Configuration

Create `backend/.env` with your own values:

```env
MONGO_URI=mongodb://127.0.0.1:27017/socialbook
JWT_SECRET=replace-with-a-long-random-secret
PORT=5000
HOST=127.0.0.1
CORS_ORIGIN=http://localhost:3000
```

Do not commit `.env` files or real credentials. The frontend reads `REACT_APP_BACKEND_URL` from `frontend/app/.env` for API requests and Socket.IO connections. Set it to your backend origin for deployment. Restart the React development server after changing environment values.

## Run Locally

Start MongoDB first, then open two terminals.

### Backend

```powershell
cd backend
npm install
npm run dev
```

Use `npm start` to start the backend without nodemon.

### Frontend

```powershell
cd frontend/app
npm install
npm start
```

The frontend is available at `http://localhost:3000`; the API is available at `http://localhost:5000`.

## Build

To create the optimized React production build:

```powershell
cd frontend/app
npm run build
```

## Future Enhancements

Potential improvements for future development:

- Add email verification, password reset, and account recovery workflows.
- Add secure two-factor authentication recovery codes and controls to disable 2FA.
- Add privacy settings, user blocking, and post/comment reporting and moderation.
- Move uploaded images to managed object storage and add image optimization.
- Expand automated frontend and backend tests, including API and real-time messaging flows.
- Add deployment automation, production logging, and health/monitoring checks.


> **Note:** This project is for Practice and Learning purpose.
