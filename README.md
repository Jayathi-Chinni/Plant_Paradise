# 🌿 PlantParadise – Full Stack Plant E-Commerce Application

PlantParadise is a full-stack e-commerce web application designed to make purchasing and managing plants easier. It provides a platform where customers can explore different plants, manage their shopping carts, place orders, and track their purchases, while sellers can manage their products and process customer orders.

The application supports three types of users: Visitors, Customers, and Sellers, each with different access permissions and functionalities.

---

## 🚀 Features

### 1. User Roles

**Visitor**
- Browse available plants.
- Search for plants.
- Filter products by category and price.
- Sort products based on available options.
- View product details.
- Access plant care information.
- Compare products.

**Customer**
- Register and log in securely.
- Browse and search for plants.
- Explore the Rare Species collection.
- Add plants to the shopping cart.
- Increase or decrease product quantities.
- Add and remove products from the wishlist.
- Compare plants.
- Place orders.
- Save delivery addresses for future purchases.
- Choose between a saved address and a new delivery address.
- Edit saved delivery addresses.
- View order history and order details.
- Track order status.
- Cancel eligible orders.
- Submit product reviews.

**Seller**
- Access a dedicated seller dashboard.
- View sales and order information.
- View product performance information.
- Add new plants.
- Edit existing products.
- Delete products.
- Manage products listed by the seller.
- View customer orders containing their products.
- Update individual order-item statuses.

### 2. Product Management
- Product listing and detail pages.
- Product search and filtering.
- Category-based browsing.
- Price filtering and sorting.
- Rare Species collection.
- Product reviews and ratings.
- Seller-specific product management.

### 3. Shopping Cart and Checkout
- Add products to the cart.
- Update product quantities.
- Remove products from the cart.
- Persistent cart functionality.
- Checkout with delivery information.
- Save delivery addresses for future orders.
- Update previously saved addresses.
- Cash on Delivery option.
- Card payment demonstration option.

### 4. Order Management
- Create customer orders.
- View order history.
- View individual order details.
- Track order progress.
- Cancel eligible orders.
- Seller-side order management.
- Individual order-item status management.

### 5. Additional Features
- Wishlist management.
- Product comparison.
- Plant care guide.
- Plant Assistant.
- Toast notifications.
- Role-based protected routes.
- Responsive user interface.

---

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- React Router DOM
- React Icons
- Vite

### Backend
- Python
- Django
- Django REST Framework
- REST APIs
- JWT Authentication

### Database
- SQLite for local development.

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman / Browser Developer Tools

---

## 📁 Project Structure

```text
PlantParadise/
│
├── backend/
│   ├── cart/
│   ├── config/
│   ├── orders/
│   ├── products/
│   ├── users/
│   ├── manage.py
│   └── db.sqlite3
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── index.html
│   ├── package.json
│   └── .env.example
│
└── README.md
```

---

## ⚙️ Installation and Setup

Follow these instructions to run PlantParadise locally.

### Prerequisites

Make sure you have installed:

- Python
- Node.js and npm
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project:

```bash
cd PlantParadise
```

### 2. Backend Setup

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install the required Python dependencies:

```bash
pip install -r requirements.txt
```

Apply database migrations:

```bash
python manage.py migrate
```

Start the Django development server:

```bash
python manage.py runserver
```

Backend server:

```text
http://127.0.0.1:8000/
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the Node.js dependencies:

```bash
npm install
```

Configure the frontend environment variables using the provided `.env.example` file and the variable names expected by the application.

Start the React development server:

```bash
npm run dev
```

Frontend application:

```text
http://localhost:5173/
```

---

## 🔐 Authentication and Authorization

PlantParadise uses JWT-based authentication to manage user sessions.

- Users can register and log in.
- Authenticated requests use access tokens.
- Protected routes restrict access to authorized users.
- Customers and sellers have different permissions.
- Seller-specific operations are restricted to sellers.
- Customer-specific operations are restricted to customers.

---

## 🔄 Application Workflow

1. Visitors browse and explore available plants.
2. Customers register or log in to access shopping features.
3. Customers add products to their shopping cart.
4. Customers proceed to checkout and provide delivery information.
5. Customers can save their delivery address for future orders.
6. Orders are created and associated with the relevant sellers.
7. Sellers manage their products and process their order items.
8. Customers can view and track their orders.

---

## 🎯 Project Objective

The primary objective of PlantParadise is to develop a practical full-stack e-commerce application while implementing concepts such as:

- Component-based frontend development.
- REST API integration.
- Authentication and authorization.
- Database design and management.
- CRUD operations.
- State management.
- Role-based access control.
- E-commerce order processing.
- Frontend and backend integration.

---

## 👩‍💻 Developer

**Jayathi Chinni**

B.Tech – Computer Science and Engineering

Interested in Python Development, Full Stack Development, and Software Engineering.

---

## 📌 Future Enhancements

- Online payment gateway integration.
- Email and order confirmation notifications.
- Product recommendations.
- Advanced seller analytics.
- Production deployment.
- Automated testing.

---

⭐ If you find this project interesting, feel free to explore the repository and share your feedback!
