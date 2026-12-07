import axios from 'axios';

const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: baseURL.replace(/\/+$/, '')
});

export const getErrorMessage = (error) =>
  error.response?.data?.error || error.message || 'Something went wrong. Please try again.';

export default api;