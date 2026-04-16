# iCloud Clone Project

This is a modern React application that mimics the iCloud aesthetic, integrated with a Node.js/MongoDB backend for user authentication.

## Features
- **Registration**: Register with Full Name, Email, Password, and Password Confirmation.
- **Login**: Secure login with JWT.
- **Dashboard**: A premium Home screen with glassmorphism and Apple-inspired icons.
- **Responsive Design**: Looks great on all screen sizes.

## Project Structure
- `backend/`: Node.js/Express server logic.
- `src/`: React frontend components.
- `package.json`: Main scripts to run both.

## How to Run

### 1. MongoDB Setup
Ensure you have MongoDB running locally or provide your own MongoDB Atlas URI in a `.env` file within the `backend/` directory:
```env
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
```

### 2. Start Developing
Run the following command in the root directory to start both the frontend and backend:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000` and the backend on `http://localhost:5000`.

## Architecture Details
- **Frontend**: React, React Router, Lucide-React (Icons), Axios, Framer Motion (Animations).
- **Backend**: Express, Mongoose, BcryptJS, JSON Web Token.
- **Aesthetics**: Glassmorphism, Inter font, custom gradients.
