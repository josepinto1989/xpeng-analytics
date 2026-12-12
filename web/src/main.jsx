import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import "./product-design/design-system.css";
import "./product-design/application.css";

createRoot(document.getElementById("root")).render(<App />);
