import React, { useState, useEffect, useCallback } from 'react';
import dishService from '../services/dishService';
import './DishesList.css';

const DishCategories = ['Десерт', 'Первое', 'Второе', 'Напиток', 'Салат', 'Суп', 'Перекус'];

const normalizeFlag = (value) => {
  if (!value) {
    return '';
  }

  return String(value)
    .toLowerCase()
    .replaceAll('_', ' ')
    .trim();
};

export default function DishesList({ onEdit, onView, refreshTrigger }) {
  const [dishes, setDishes] = useState([]);
  const [filteredDishes, setFilteredDishes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState('');

  const [filters, setFilters] = useState({
    category: '',
    flags: {
      vegan: false,
      glutenFree: false,
      sugarFree: false,
    },
    search: '',
  });

  const loadDishes = useCallback(async () => {
    try {
      setLoading(true);
      const data = await dishService.getDishes();
      setDishes(data);
      setErrors('');
    } catch (error) {
      setErrors('Ошибка при загрузке блюд');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDishes();
  }, [refreshTrigger, loadDishes]);

  const getDishFlagsSet = useCallback((flagsValue) => {
    const result = new Set();

    if (!flagsValue || flagsValue === 'None') {
      return result;
    }

    if (typeof flagsValue === 'number') {
      if (flagsValue & 1) result.add('веган');
      if (flagsValue & 2) result.add('без глютена');
      if (flagsValue & 4) result.add('без сахара');
      return result;
    }

    if (typeof flagsValue === 'string') {
      flagsValue
        .split(',')
        .map((part) => normalizeFlag(part))
        .filter(Boolean)
        .forEach((flag) => result.add(flag));
    }

    return result;
  }, []);

  useEffect(() => {
    const normalizedSearch = filters.search.trim().toLowerCase();

    const nextFiltered = dishes.filter((dish) => {
      const dishCategory = getDishCategory(dish.category).toLowerCase();
      const matchesCategory = !filters.category || dishCategory === filters.category.toLowerCase();

      const dishFlags = getDishFlagsSet(dish.flags);
      const matchesVegan = !filters.flags.vegan || dishFlags.has('веган');
      const matchesGlutenFree = !filters.flags.glutenFree || dishFlags.has('без глютена');
      const matchesSugarFree = !filters.flags.sugarFree || dishFlags.has('без сахара');

      const dishName = String(dish.name || '').toLowerCase();
      const matchesSearch = !normalizedSearch || dishName.includes(normalizedSearch);

      return (
        matchesCategory &&
        matchesVegan &&
        matchesGlutenFree &&
        matchesSugarFree &&
        matchesSearch
      );
    });

    setFilteredDishes(nextFiltered);
  }, [dishes, filters, getDishFlagsSet]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFlagFilterChange = (e) => {
    const { name, checked } = e.target;

    setFilters((prev) => ({
      ...prev,
      flags: {
        ...prev.flags,
        [name]: checked,
      },
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      category: '',
      flags: {
        vegan: false,
        glutenFree: false,
        sugarFree: false,
      },
      search: '',
    });
  };

  const getDishFlags = (flagsValue) => {
    if (!flagsValue || flagsValue === 'None') {
      return '-';
    }

    if (typeof flagsValue === 'number') {
      const names = [];
      if (flagsValue & 1) names.push('Веган');
      if (flagsValue & 2) names.push('Без глютена');
      if (flagsValue & 4) names.push('Без сахара');
      return names.length > 0 ? names.join(', ') : '-';
    }

    if (typeof flagsValue === 'string' && flagsValue !== '') {
      return flagsValue.replaceAll('Без_глютена', 'Без глютена').replaceAll('Без_сахара', 'Без сахара');
    }

    return '-';
  };

  const getDishCategory = (categoryValue) => {
    if (typeof categoryValue === 'number') {
      return DishCategories[categoryValue] || '-';
    }

    const numericValue = parseInt(categoryValue, 10);
    if (!Number.isNaN(numericValue)) {
      return DishCategories[numericValue] || '-';
    }

    return categoryValue || '-';
  };

  const formatDateTime = (value) => {
    if (!value) {
      return '-';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleString('ru-RU');
  };

  const getFirstPhoto = (photos) => {
    if (!Array.isArray(photos) || photos.length === 0) {
      return '';
    }
    return photos[0] || '';
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  return (
    <div className="dishes-list">
      {errors && <div className="error-message">{errors}</div>}

      <div className="filters-section">
        <div className="filter-group">
          <label htmlFor="category-filter">Категория:</label>
          <select
            id="category-filter"
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
          >
            <option value="">Все категории</option>
            {DishCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="flags-filter">Флаги:</label>
          <div id="flags-filter" className="flags-filter-list">
            <label className="flag-checkbox">
              <input
                type="checkbox"
                name="vegan"
                checked={filters.flags.vegan}
                onChange={handleFlagFilterChange}
              />
              Веган
            </label>
            <label className="flag-checkbox">
              <input
                type="checkbox"
                name="glutenFree"
                checked={filters.flags.glutenFree}
                onChange={handleFlagFilterChange}
              />
              Без глютена
            </label>
            <label className="flag-checkbox">
              <input
                type="checkbox"
                name="sugarFree"
                checked={filters.flags.sugarFree}
                onChange={handleFlagFilterChange}
              />
              Без сахара
            </label>
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="search-input">Поиск:</label>
          <input
            id="search-input"
            type="text"
            name="search"
            placeholder="Название блюда..."
            value={filters.search}
            onChange={handleFilterChange}
          />
        </div>

        <button onClick={handleResetFilters} className="btn-reset">
          Сбросить фильтры
        </button>
      </div>

      {filteredDishes.length === 0 ? (
        <div className="empty-message">Блюда не найдены</div>
      ) : (
        <table className="dishes-table">
          <thead>
            <tr>
              <th>Фото</th>
              <th>Название</th>
              <th>Категория</th>
              <th>Флаги</th>
              <th>Калории</th>
              <th>Белки (г)</th>
              <th>Жиры (г)</th>
              <th>Углеводы (г)</th>
              <th>Создано</th>
              <th>Обновлено</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {filteredDishes.map((dish) => (
              <tr key={dish.id}>
                <td>
                  {getFirstPhoto(dish.photos) ? (
                    <img
                      src={getFirstPhoto(dish.photos)}
                      alt={dish.name}
                      className="list-photo-thumb"
                    />
                  ) : (
                    <span className="list-photo-placeholder">-</span>
                  )}
                </td>
                <td className="name-cell">{dish.name}</td>
                <td>{getDishCategory(dish.category)}</td>
                <td>{getDishFlags(dish.flags)}</td>
                <td>{dish.calories}</td>
                <td>{dish.proteins}</td>
                <td>{dish.fats}</td>
                <td>{dish.carbs}</td>
                <td>{formatDateTime(dish.createdAt)}</td>
                <td>{formatDateTime(dish.updatedAt)}</td>
                <td className="actions-cell">
                  <button
                    className="btn-view"
                    onClick={() => onView(dish.id)}
                    title="Просмотр"
                  >
                    👁️
                  </button>
                  <button
                    className="btn-edit"
                    onClick={() => onEdit(dish.id)}
                    title="Редактирование"
                  >
                    ✏️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
