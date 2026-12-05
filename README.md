# Restaurant Menu Management System (Backend)

A clean, lightweight REST API backend for managing restaurant menu categories and food items, built with Node.js, Express.js, MongoDB Atlas, Mongoose, and JWT authentication.

## Features

- **User Authentication**: Registration and login with password hashing (`bcryptjs`) and JSON Web Tokens (`jsonwebtoken`).
- **Protected Routes**: JWT middleware protects all category and menu modification routes (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Category Management**: Full CRUD operations for menu categories with duplicate-name checks and safe deletion protection.
- **Menu Item Management**: Full CRUD operations for food items, availability toggle (`PATCH`), and Mongoose `ObjectId` references with `.populate()` for category details.
- **Validation & Error Handling**: Input validation for required fields, email format, password length (minimum 8 characters), valid MongoDB ObjectIds, and non-negative prices with consistent JSON responses.
- **Deployment Ready**: Configured for MongoDB Atlas and Render deployment with a health check endpoint at `GET /`.

## Technologies Used

- **Node.js** (v18.11+ recommended for built-in `--watch` mode)
- **Express.js**
- **MongoDB Atlas** & **Mongoose**
- **JavaScript (CommonJS)**
- **jsonwebtoken (JWT)**
- **bcryptjs**
- **dotenv**
- **cors**

## Project Structure

```text
restaurant-menu-management/
├── config/
│   └── db.js
├── models/
│   ├── User.js
│   ├── Category.js
│   └── MenuItem.js
├── routes/
│   ├── authRoutes.js
│   ├── categoryRoutes.js
│   └── menuRoutes.js
├── middleware/
│   └── auth.js
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── Restaurant_Menu_API.postman_collection.json
└── README.md
```

## Installation

1. Clone or download the project repository.
2. Open a terminal inside the project folder and install dependencies:

```bash
npm install
```

## Environment Configuration

1. Create a `.env` file in the project root by copying `.env.example`:

```bash
cp .env.example .env
```

2. Update the values in `.env` with your MongoDB Atlas connection string and JWT secret:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/restaurant_menu?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_change_this
```

> **Note:** Never commit the `.env` file to version control. It is already listed in `.gitignore`.

## How to Run Locally

Start in development mode (auto-restarts on file changes using Node.js `--watch`):

```bash
npm run dev
```

Start in production mode:

```bash
npm start
```

Once started, open `http://localhost:5000/` to verify the health check response:

```json
{
  "success": true,
  "message": "Restaurant Menu Management API is running"
}
```

## API Endpoints

### Health Check

| Method | Endpoint | Auth | Description |
| ------ | -------- | ---- | ----------- |
| `GET`  | `/`      | No   | API health check |

### Authentication

| Method | Endpoint             | Auth | Description |
| ------ | -------------------- | ---- | ----------- |
| `POST` | `/api/auth/register` | No   | Register a new user |
| `POST` | `/api/auth/login`    | No   | Login and receive a JWT token |

### Categories

| Method   | Endpoint              | Auth | Description |
| -------- | --------------------- | ---- | ----------- |
| `POST`   | `/api/categories`     | Yes  | Add a new category |
| `GET`    | `/api/categories`     | No   | Get all categories |
| `GET`    | `/api/categories/:id` | No   | Get a single category by ID |
| `PUT`    | `/api/categories/:id` | Yes  | Update a category |
| `DELETE` | `/api/categories/:id` | Yes  | Delete a category (blocked if linked menu items exist) |

### Menu Items

| Method   | Endpoint                      | Auth | Description |
| -------- | ----------------------------- | ---- | ----------- |
| `POST`   | `/api/menu`                   | Yes  | Add a new food item |
| `GET`    | `/api/menu`                   | No   | Get all food items (with category details) |
| `GET`    | `/api/menu/:id`               | No   | Get a single food item (with category details) |
| `PUT`    | `/api/menu/:id`               | Yes  | Update a food item |
| `PATCH`  | `/api/menu/:id/availability`  | Yes  | Update food item availability (`isAvailable`) |
| `DELETE` | `/api/menu/:id`               | Yes  | Delete a food item |

For all protected endpoints, include the JWT token in the `Authorization` header:

```text
Authorization: Bearer <your_jwt_token>
```

## Postman Testing

1. Open Postman and click **Import**.
2. Select `Restaurant_Menu_API.postman_collection.json` from the project root.
3. Create a Postman **Environment** (for example, `Restaurant Menu Local`) with the following variables:
   - `baseUrl` = `http://localhost:5000` (or your Render URL)
   - `token` = *(leave blank; automatically populated by the Login request)*
   - `categoryId` = *(leave blank; automatically populated by Add Category)*
   - `menuItemId` = *(leave blank; automatically populated by Add Menu Item)*
4. Select the environment in the top-right dropdown in Postman.
5. Run the requests in order (`Health Check` -> `1. Register` -> `2. Login` -> `3. Add Category` -> ... -> `13. Delete Category`), or run the entire collection via **Collection Runner**.
   - After **2. Login** succeeds, its test script automatically saves the JWT token into the `token` environment variable so all protected routes authenticate automatically.
   - **13. Delete Category** is placed after **12. Delete Menu Item** so the full collection runs cleanly end-to-end without violating category references.

## Render Deployment

1. Push this project to a GitHub repository (make sure `.env` is **not** committed).
2. Sign in to [Render](https://render.com) and click **New +** -> **Web Service**.
3. Connect your GitHub repository.
4. Configure the service settings:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Under **Environment Variables**, add:
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a strong random secret key
   - *(Render sets `PORT` automatically; `server.js` reads `process.env.PORT`)*
6. In **MongoDB Atlas** -> **Network Access**, allow access from Render (e.g., `0.0.0.0/0` for student/demo deployments or Render's outbound IPs).
7. Click **Create Web Service**. Once deployed, visit your Render service URL (`GET /`) to confirm the health check responds with:
   `{ "success": true, "message": "Restaurant Menu Management API is running" }`.
