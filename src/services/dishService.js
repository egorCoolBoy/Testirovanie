import axios from 'axios';

const API_URL = 'http://localhost:5189/api/dishes';

const dishService = {
  getDishes: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.flags) params.append('flags', filters.flags);
    if (filters.search) params.append('search', filters.search);
    if (filters.sort) params.append('sort', filters.sort);

    const queryString = params.toString();
    const url = queryString ? `${API_URL}?${queryString}` : API_URL;

    const response = await axios.get(url);
    return response.data;
  },

  getDishById: async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
  },

  createDish: async (data) => {
    const response = await axios.post(API_URL, data);
    return response.data;
  },

  updateDish: async (id, data) => {
    const response = await axios.put(`${API_URL}/${id}`, data);
    return response.data;
  },

  calculateNutrition: async ({ ingredients, portionSize }) => {
    const response = await axios.post(`${API_URL}/calculate-nutrition`, {
      ingredients,
      portionSize,
    });
    return response.data;
  },

  deleteDish: async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
  },
};

export default dishService;
