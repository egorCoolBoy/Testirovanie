import axios from 'axios';

const API_BASE_URL = '/api/products';

const productService = {
  // Получить список всех продуктов с фильтрацией и сортировкой
  getProducts: async (filters = {}) => {
    try {
      const params = {};
      if (filters.category) params.category = filters.category;
      if (filters.cooking) params.cooking = filters.cooking;
      if (filters.flags) params.flags = filters.flags;
      if (filters.search) params.search = filters.search;
      if (filters.sort) params.sort = filters.sort;

      const response = await axios.get(API_BASE_URL, { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении продуктов:', error);
      throw error;
    }
  },

  // Получить один продукт по ID
  getProductById: async (id) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/${id}`);
      if (Array.isArray(response.data)) {
        return response.data[0] || null;
      }
      return response.data;
    } catch (error) {
      console.error(`Ошибка при получении продукта ${id}:`, error);
      throw error;
    }
  },

  // Создать новый продукт
  createProduct: async (productData) => {
    try {
      const response = await axios.post(API_BASE_URL, productData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании продукта:', error);
      throw error;
    }
  },

  // Обновить существующий продукт
  updateProduct: async (id, productData) => {
    try {
      const response = await axios.put(`${API_BASE_URL}/${id}`, productData);
      return response.data;
    } catch (error) {
      console.error(`Ошибка при обновлении продукта ${id}:`, error);
      throw error;
    }
  },

  // Удалить продукт
  deleteProduct: async (id) => {
    try {
      const response = await axios.delete(`${API_BASE_URL}/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Ошибка при удалении продукта ${id}:`, error);
      throw error;
    }
  },
};

export default productService;
