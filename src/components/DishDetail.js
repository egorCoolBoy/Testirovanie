import React, { useState, useEffect } from 'react';
import dishService from '../services/dishService';
import productService from '../services/productService';
import './DishDetail.css';

const DishCategories = ['Десерт', 'Первое', 'Второе', 'Напиток', 'Салат', 'Суп', 'Перекус'];

export default function DishDetail({ dishId, onDeleted }) {
  const [dish, setDish] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDish();
    loadProducts();
  }, [dishId]);

  const loadDish = async () => {
    try {
      setLoading(true);
      const data = await dishService.getDishById(dishId);
      setDish(data);
    } catch (err) {
      setError('Ошибка при загрузке блюда');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await productService.getProducts();
      setProducts(data);
    } catch (err) {
      console.error('Ошибка при загрузке продуктов:', err);
    }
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

  const handleDelete = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить это блюдо?')) {
      return;
    }

    try {
      setLoading(true);
      await dishService.deleteDish(dishId);
      alert('Блюдо успешно удалено');
      if (onDeleted) {
        onDeleted();
      }
    } catch (err) {
      setError('Ошибка при удалении блюда');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!dish) {
    return <div className="error-message">Блюдо не найдено</div>;
  }

  return (
    <div className="dish-detail">
      <div className="detail-header-info">
        <h2>{dish.name}</h2>
        <button onClick={handleDelete} className="btn-delete" disabled={loading}>
          🗑️ Удалить блюдо
        </button>
      </div>

      {dish.photos && dish.photos.length > 0 && (
        <div className="photo-gallery">
          <div className="main-photo">
            <img src={dish.photos[0]} alt={dish.name} />
          </div>
          {dish.photos.length > 1 && (
            <div className="thumbnail-gallery">
              {dish.photos.map((photo, idx) => (
                <img
                  key={idx}
                  src={photo}
                  alt={`Фото ${idx + 1}`}
                  className="thumbnail"
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="detail-grid">
        <div className="detail-item">
          <span className="detail-label">Категория:</span>
          <span className="detail-value">{getDishCategory(dish.category)}</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Размер порции:</span>
          <span className="detail-value">{dish.portionSize} г</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Флаги:</span>
          <span className="detail-value">{getDishFlags(dish.flags)}</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Калории:</span>
          <span className="detail-value">{dish.calories} ккал</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Белки:</span>
          <span className="detail-value">{dish.proteins} г</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Жиры:</span>
          <span className="detail-value">{dish.fats} г</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Углеводы:</span>
          <span className="detail-value">{dish.carbs} г</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Дата создания:</span>
          <span className="detail-value">{formatDateTime(dish.createdAt)}</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Дата обновления:</span>
          <span className="detail-value">{formatDateTime(dish.updatedAt)}</span>
        </div>
      </div>

      {dish.composition && dish.composition.length > 0 && (
        <div className="composition-section">
          <h3>Состав блюда</h3>
          <table className="composition-detail-table">
            <thead>
              <tr>
                <th>Продукт</th>
                <th>Количество (г)</th>
                <th>Калории</th>
                <th>Белки (г)</th>
                <th>Жиры (г)</th>
                <th>Углеводы (г)</th>
              </tr>
            </thead>
            <tbody>
              {dish.composition.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;

                const multiplier = item.quantity / 100;
                const calories = product.calories * multiplier;
                const proteins = product.proteins * multiplier;
                const fats = product.fats * multiplier;
                const carbs = product.carbs * multiplier;

                return (
                  <tr key={item.productId}>
                    <td>{product.name}</td>
                    <td>{item.quantity}</td>
                    <td>{Math.round(calories)}</td>
                    <td>{(Math.round(proteins * 10) / 10).toFixed(1)}</td>
                    <td>{(Math.round(fats * 10) / 10).toFixed(1)}</td>
                    <td>{(Math.round(carbs * 10) / 10).toFixed(1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
