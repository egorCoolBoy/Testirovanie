import React, { useState, useEffect, useCallback } from 'react';
import productService from '../services/productService';
import './ProductsList.css';

const ProductsList = ({ onEdit, onView, onDeleteSuccess }) => {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [cooking, setCooking] = useState('');
  const [flags, setFlags] = useState('');
  const [sort, setSort] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const flagsMap = {
    1: 'Веган',
    2: 'Без глютена',
    4: 'Без сахара',
  };

  const categoryMap = [
    'Замороженный',
    'Мясной',
    'Овощи',
    'Зелень',
    'Специи',
    'Крупы',
    'Консервы',
    'Жидкость',
    'Сладости',
  ];

  const cookingMap = ['Готовый', 'Полуфабрикат', 'Требует приготовления'];

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const filters = {
        search,
        category,
        cooking,
        flags,
        sort,
      };
      const data = await productService.getProducts(filters);
      setProducts(data || []);
    } catch (err) {
      setError('Ошибка при загрузке продуктов');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, category, cooking, flags, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async (id, productName) => {
    if (!window.confirm(`Вы уверены, что хотите удалить продукт "${productName}"?`)) {
      return;
    }

    try {
      await productService.deleteProduct(id);
      alert('Продукт успешно удален');
      if (onDeleteSuccess) {
        onDeleteSuccess();
      }
      loadProducts();
    } catch (error) {
      const responseData = error.response?.data;

      const collectDishNames = (value, acc = []) => {
        if (!value) {
          return acc;
        }

        if (Array.isArray(value)) {
          value.forEach((item) => collectDishNames(item, acc));
          return acc;
        }

        if (typeof value === 'string') {
          const trimmed = value.trim();
          if (trimmed) {
            acc.push(trimmed);
          }
          return acc;
        }

        if (typeof value === 'object') {
          if (typeof value.name === 'string' && value.name.trim()) {
            acc.push(value.name.trim());
          }
          if (typeof value.title === 'string' && value.title.trim()) {
            acc.push(value.title.trim());
          }

          ['dish', 'dishes', 'dishNames', 'relatedDishes', 'usedInDishes'].forEach((key) => {
            if (value[key] !== undefined) {
              collectDishNames(value[key], acc);
            }
          });
        }

        return acc;
      };

      const uniqueDishNames = [...new Set(collectDishNames(responseData))].filter(
        (dishName) => dishName.length > 0
      );

      if (uniqueDishNames.length > 0) {
        const serverMessage = responseData?.message || 'Продукт используется в блюдах и не может быть удален.';
        const dishesListText = uniqueDishNames.map((dishName) => `- ${dishName}`).join('\n');

        alert(`${serverMessage}\n\nИспользуется в блюдах:\n${dishesListText}`);
        return;
      }

      alert(responseData?.message || 'Ошибка при удалении продукта');
    }
  };

  const getFlags = (flagValue) => {
    // Обработка строковых флагов от бэкенда
    if (!flagValue || flagValue === 'None' || flagValue === null) {
      return '-';
    }
    
    // Если это строка вида "Веган" или "Веган, Без глютена"
    if (typeof flagValue === 'string' && flagValue !== '') {
      return flagValue;
    }
    
    // Обработка числовых флагов (битовая маска)
    let numValue = 0;
    if (typeof flagValue === 'string') {
      numValue = parseInt(flagValue, 10) || 0;
    } else if (typeof flagValue === 'number') {
      numValue = flagValue;
    }
    
    if (numValue === 0) {
      return '-';
    }
    
    const flagList = [];
    for (const [bit, name] of Object.entries(flagsMap)) {
      const bitValue = parseInt(bit, 10);
      if ((numValue & bitValue) === bitValue) {
        flagList.push(name);
      }
    }
    return flagList.length > 0 ? flagList.join(', ') : '-';
  };

  const getCategory = (categoryValue) => {
    if (typeof categoryValue === 'number') {
      return categoryMap[categoryValue] || '-';
    }

    const numericValue = parseInt(categoryValue, 10);
    if (!Number.isNaN(numericValue)) {
      return categoryMap[numericValue] || '-';
    }

    return categoryValue || '-';
  };

  const getCooking = (cookingValue) => {
    if (typeof cookingValue === 'number') {
      return cookingMap[cookingValue] || '-';
    }

    const numericValue = parseInt(cookingValue, 10);
    if (!Number.isNaN(numericValue)) {
      return cookingMap[numericValue] || '-';
    }

    if (cookingValue === 'Готовый_к_употреблению') {
      return 'Готовый';
    }
    if (cookingValue === 'Требует_приготовления') {
      return 'Требует приготовления';
    }
    if (cookingValue === 'Полуфабрикат') {
      return 'Полуфабрикат';
    }

    return cookingValue || '-';
  };

  const getFirstPhoto = (photos) => {
    if (!Array.isArray(photos) || photos.length === 0) {
      return '';
    }
    return photos[0] || '';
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

  if (error && !loading) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="products-list">
      <h1>Управление продуктами</h1>

      <div className="filters-section">
        <h3>Фильтры и поиск</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label htmlFor="search">Поиск по названию</label>
            <input
              id="search"
              type="text"
              placeholder="Введите название продукта..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="category">Категория</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Все категории</option>
              <option value="Замороженный">Замороженный</option>
              <option value="Мясной">Мясной</option>
              <option value="Овощи">Овощи</option>
              <option value="Зелень">Зелень</option>
              <option value="Специи">Специи</option>
              <option value="Крупы">Крупы</option>
              <option value="Консервы">Консервы</option>
              <option value="Жидкость">Жидкость</option>
              <option value="Сладости">Сладости</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="cooking">Готовка</label>
            <select value={cooking} onChange={(e) => setCooking(e.target.value)}>
              <option value="">Любая готовность</option>
              <option value="Готовый_к_употреблению">Готовый к употреблению</option>
              <option value="Полуфабрикат">Полуфабрикат</option>
              <option value="Требует_приготовления">Требует приготовления</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="flags">Флаги</label>
            <select value={flags} onChange={(e) => setFlags(e.target.value)}>
              <option value="">Все флаги</option>
              <option value="1">Веган</option>
              <option value="2">Без глютена</option>
              <option value="4">Без сахара</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="sort">Сортировка</label>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">Без сортировки</option>
              <option value="name">По названию (А-Я)</option>
              <option value="calories">По калорийности</option>
              <option value="proteins">По белкам</option>
              <option value="fats">По жирам</option>
              <option value="carbs">По углеводам</option>
            </select>
          </div>
        </div>
      </div>

      {loading && <div className="loading">Загрузка...</div>}

      {!loading && products.length === 0 ? (
        <div className="no-products">По вашему запросу продуктов не найдено</div>
      ) : (
        <div className="products-table-container">
          <table className="products-table">
            <thead>
              <tr>
                <th>Фото</th>
                <th>Название</th>
                <th>Описание</th>
                <th>Ккал</th>
                <th>Б (г)</th>
                <th>Ж (г)</th>
                <th>У (г)</th>
                <th>Категория</th>
                <th>Готовка</th>
                <th>Флаги</th>
                <th>Создано</th>
                <th>Обновлено</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    {getFirstPhoto(product.photos) ? (
                      <img
                        src={getFirstPhoto(product.photos)}
                        alt={product.name}
                        className="list-photo-thumb"
                      />
                    ) : (
                      <span className="list-photo-placeholder">-</span>
                    )}
                  </td>
                  <td className="name-cell">{product.name}</td>
                  <td className="description-cell">
                    {product.description || product.Description || product.composition || product.Composition || '-'}
                  </td>
                  <td>{product.calories}</td>
                  <td>{product.proteins}</td>
                  <td>{product.fats}</td>
                  <td>{product.carbs}</td>
                  <td>{getCategory(product.category)}</td>
                  <td>{getCooking(product.cooking)}</td>
                  <td>{getFlags(product.flags)}</td>
                  <td>{formatDateTime(product.createdAt)}</td>
                  <td>{formatDateTime(product.updatedAt)}</td>
                  <td className="actions-cell">
                    <button
                      className="btn-view"
                      onClick={() => onView(product.id)}
                      title="Просмотр"
                    >
                      👁️
                    </button>
                    <button
                      className="btn-edit"
                      onClick={() => onEdit(product.id)}
                      title="Редактирование"
                    >
                      ✎️
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(product.id, product.name)}
                      title="Удаление"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ProductsList;
