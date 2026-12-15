# SpiceCraft — Modern Food Ordering Web Application

A responsive, multi-page food ordering web platform built with **HTML5, CSS3, Vanilla JavaScript, LocalStorage, Google Fonts, and Lucide Icons**. Designed as a clean, production-style Computer Science Engineering (CSE) portfolio project ready for GitHub and Vercel deployment.

## Features
- **8 Complete Pages**: Home, Food Menu, Food Details, Shopping Cart, Checkout, Order Confirmation, About Us, and Contact Us.
- **24 Curated Dishes**: Across 7 categories (Biryani, Pizza, Burgers, Chinese, Starters, Desserts, Beverages) with Indian Rupee (`₹`) pricing and Veg/Non-Veg indicators.
- **Live Filtering & Sorting**: Real-time search, category tabs, Veg/Non-Veg dietary filter, and sorting by popularity, price, or rating.
- **Persistent Cart & Wishlist**: Powered by `localStorage` so cart items, quantities, wishlist bookmarks, and applied coupons survive page reloads.
- **Coupons & Delivery Calculation**: Interactive discount codes (`SPICE20`, `WELCOME50`, `FREEDEL`) and automatic free-delivery threshold calculation (`₹499+`).
- **Checkout & Demo Confirmation**: Full client-side form validation (name, 10-digit Indian phone, email, address, city, 6-digit PIN code) generating a unique demo Order ID (`SPC-YYMMDD-XXXX`).
- **Responsive Design**: Mobile-first grid/flexbox layouts with a slide-out mobile drawer, toast notifications, and back-to-top button.

## Project Structure
```text
├── index.html
├── menu.html
├── food-details.html
├── cart.html
├── checkout.html
├── order-success.html
├── about.html
├── contact.html
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── data.js
│   ├── cart.js
│   ├── app.js
│   └── checkout.js
└── assets/
    ├── images/
    ├── icons/
    └── logo/
```

## Running Locally
Open `index.html` with a local static server (e.g., VS Code Live Server, `npx serve`, or `python -m http.server`).

> **Note:** This is a frontend portfolio demonstration. Checkout uses simulated Cash on Delivery and does not process real payments.
