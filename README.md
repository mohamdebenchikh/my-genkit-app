# My Genkit App

This project is a hands-on exploration of the Genkit AI framework, created for learning and demonstration purposes. It showcases how to build AI-powered applications with a React/Shadcn UI frontend and a Node.js/Express backend.

## Technologies Used

### Frontend
- React
- Vite
- Shadcn UI
- Tailwind CSS
- TypeScript

### Backend
- Node.js
- Express
- Genkit AI
- TypeScript

## Getting Started

### Prerequisites
- Node.js and npm installed
- Genkit CLI installed

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   ```
2. **Install server dependencies:**
   ```bash
   cd server
   npm install
   ```
3. **Install client dependencies:**
   ```bash
   cd ../client
   npm install
   ```

### Running the application

1. **Start the server:**
   ```bash
   cd ../server
   npm run dev
   ```
2. **Start the client:**
   ```bash
   cd ../client
   npm run dev
   ```

## Features

The application provides the following AI-powered features:

- **Simple Flow:** A basic example of a Genkit flow.
- **Blog Post Flow:** Generates a blog post based on a given topic.
- **Advanced Blog Post Flow:** Generates a more detailed blog post with sections and a conclusion.
- **Image Generation Flow:** Generates an image based on a given prompt.
- **Conversation Flow:** A conversational AI that can answer questions and have a conversation.

## Folder Structure

```
.
├── client/         # React frontend
│   ├── src/
│   │   ├── components/ # Shadcn UI components
│   │   ├── pages/      # Different AI flow pages
│   │   └── App.tsx     # Main application component
│   └── package.json
└── server/         # Node.js backend
    ├── src/
    │   ├── ai/
    │   │   ├── flows/  # Genkit AI flows
    │   │   └── schemes/ # Zod schemas for AI flows
    │   └── index.ts    # Express server entry point
    └── package.json
```
