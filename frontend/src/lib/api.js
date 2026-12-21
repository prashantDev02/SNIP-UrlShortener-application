import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_ || "http://localhost:3000",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

export default api;