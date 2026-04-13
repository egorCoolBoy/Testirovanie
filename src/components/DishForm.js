import React, { useState, useEffect } from 'react';
import dishService from '../services/dishService';
import productService from '../services/productService';
import './DishForm.css';

const DishCategories = ['Десерт', 'Первое', 'Второе', 'Напиток', 'Салат', 'Суп', 'Перекус'];
const MacrosMap = {
  '!десерт': 'Десерт',
  '!первое': 'Первое',
  '!второе': 'Второе',
  '!напиток': 'Напиток',
  '!салат': 'Салат',
  '!суп': 'Суп',
  '!перекус': 'Перекус',
};

export default function DishForm({ dishId, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    photos: [],
    category: '',
    portionSize: 100,
    calories: 0,
    proteins: 0,
    fats: 0,
    carbs: 0,
    flags: 0,
    composition: [],
    createdAt: null,
    updatedAt: null,
  });

  const [photoInput, setPhotoInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedProductQty, setSelectedProductQty] = useState(100);
  const [calculatingKBZU, setCalculatingKBZU] = useState(false);
  const [calculatedKBZU, setCalculatedKBZU] = useState({
    calories: 0,
    proteins: 0,
    fats: 0,
    carbs: 0,
  });
  const [availableFlags, setAvailableFlags] = useState({
    vegan: true,
    glutenFree: true,
    sugarFree: true,
  });

  const isEdit = !!dishId;

  useEffect(() => {
    loadProducts();
    if (dishId) {
      loadDish(dishId);
    }
  }, [dishId]);

  useEffect(() => {
    updateAvailableFlags();
  }, [formData.composition, products]);

  const loadProducts = async () => {
    try {
      const data = await productService.getProducts();
      setProducts(data);
    } catch (error) {
      console.error('Ошибка при загрузке продуктов:', error);
    }
  };

  const convertFlagsToNumber = (flagsValue) => {
    if (typeof flagsValue === 'number') {
      return flagsValue;
    }
    if (!flagsValue || flagsValue === 'None') {
      return 0;
    }
    if (typeof flagsValue === 'string') {
      const numericMask = parseInt(flagsValue, 10);
      if (!Number.isNaN(numericMask)) {
        return numericMask;
      }

      let flagsMask = 0;
      const normalizedValue = flagsValue.toLowerCase();

      if (normalizedValue.includes('веган') || normalizedValue.includes('vegan')) {
        flagsMask |= 1;
      }
      if (
        normalizedValue.includes('без глютена') ||
        normalizedValue.includes('без_глютена') ||
        normalizedValue.includes('glutenfree')
      ) {
        flagsMask |= 2;
      }
      if (
        normalizedValue.includes('без сахара') ||
        normalizedValue.includes('без_сахара') ||
        normalizedValue.includes('sugarfree')
      ) {
        flagsMask |= 4;
      }
      return flagsMask;
    }
    return 0;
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

  const convertNumberToFlags = (flagsMask) => {
    return Number(flagsMask) || 0;
  };

  const convertCategoryToCode = (categoryValue) => {
    if (typeof categoryValue === 'number') {
      return categoryValue;
    }

    const numericValue = parseInt(categoryValue, 10);
    if (!Number.isNaN(numericValue)) {
      return numericValue;
    }

    const index = DishCategories.indexOf(categoryValue);
    return index >= 0 ? index : 0;
  };

  const convertCategoryToName = (categoryValue) => {
    if (typeof categoryValue === 'number') {
      return DishCategories[categoryValue] || '';
    }

    const numericValue = parseInt(categoryValue, 10);
    if (!Number.isNaN(numericValue)) {
      return DishCategories[numericValue] || '';
    }

    return categoryValue || '';
  };

  const loadDish = async (id) => {
    try {
      setLoading(true);
      const dish = await dishService.getDishById(id);
      const normalizedComposition = (dish.composition || []).map((item) => ({
        id: item.id,
        productId: item.productId || item.product?.id,
        quantity: item.quantity,
      }));
      const convertedDish = {
        ...dish,
        photos: Array.isArray(dish.photos) ? dish.photos : [],
        category: convertCategoryToName(dish.category),
        flags: convertFlagsToNumber(dish.flags),
        composition: normalizedComposition,
      };
      setFormData(convertedDish);
    } catch (error) {
      setErrors({ general: 'Ошибка при загрузке блюда' });
    } finally {
      setLoading(false);
    }
  };

  const calculateKBZU = async () => {
    if (formData.composition.length === 0) {
      const emptyValues = {
        calories: 0,
        proteins: 0,
        fats: 0,
        carbs: 0,
      };
      setCalculatedKBZU(emptyValues);
      setFormData((prev) => ({
        ...prev,
        ...emptyValues,
      }));
      return;
    }

    const ingredients = formData.composition
      .map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }))
      .filter((item) => item.productId && item.quantity > 0);

    if (ingredients.length === 0) {
      return;
    }

    try {
      setCalculatingKBZU(true);
      setErrors((prev) => ({ ...prev, kbzu: undefined }));

      const result = await dishService.calculateNutrition({
        ingredients,
        portionSize: formData.portionSize,
      });

      const calculatedValues = {
        calories: Number(result?.calories ?? 0),
        proteins: Number(result?.proteins ?? 0),
        fats: Number(result?.fats ?? 0),
        carbs: Number(result?.carbs ?? 0),
      };

      setCalculatedKBZU(calculatedValues);
      setFormData((prev) => ({
        ...prev,
        ...calculatedValues,
      }));
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        kbzu: error?.response?.data?.message || 'Не удалось рассчитать КБЖУ на сервере',
      }));
    } finally {
      setCalculatingKBZU(false);
    }
  };

  const updateAvailableFlags = () => {
    if (formData.composition.length === 0) {
      setAvailableFlags({
        vegan: true,
        glutenFree: true,
        sugarFree: true,
      });
      return;
    }

    let veganAvailable = true;
    let glutenFreeAvailable = true;
    let sugarFreeAvailable = true;

    formData.composition.forEach((compItem) => {
      const product = products.find((p) => p.id === compItem.productId);
      if (product) {
        const productFlags = convertFlagsToNumber(product.flags);
        if (!(productFlags & 1)) veganAvailable = false;
        if (!(productFlags & 2)) glutenFreeAvailable = false;
        if (!(productFlags & 4)) sugarFreeAvailable = false;
      }
    });

    const newAvailable = {
      vegan: veganAvailable,
      glutenFree: glutenFreeAvailable,
      sugarFree: sugarFreeAvailable,
    };

    setAvailableFlags(newAvailable);

    // Автоматически снимаем флаги, которые больше недоступны
    setFormData((prev) => {
      let newFlags = prev.flags;
      if (!newAvailable.vegan && prev.flags & 1) {
        newFlags &= ~1;
      }
      if (!newAvailable.glutenFree && prev.flags & 2) {
        newFlags &= ~2;
      }
      if (!newAvailable.sugarFree && prev.flags & 4) {
        newFlags &= ~4;
      }
      return { ...prev, flags: newFlags };
    });
  };

  const extractCategoryFromName = (name) => {
    for (const [macro, category] of Object.entries(MacrosMap)) {
      if (name.includes(macro)) {
        return {
          category,
          nameWithoutMacro: name.replace(macro, '').trim(),
        };
      }
    }
    return { category: '', nameWithoutMacro: name };
  };

  const handleNameChange = (e) => {
    const newName = e.target.value;
    const { category } = extractCategoryFromName(newName);
    setFormData((prev) => ({
      ...prev,
      name: newName,
      // Категория из формы имеет приоритет, но используем макрос если форма пуста
      category: prev.category || category,
    }));
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  };

  const handleCategoryChange = (e) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      category: value,
    }));
  };

  const handleFlagChange = (bitValue) => {
    const currentFlags = formData.flags;
    const newFlags = currentFlags & bitValue ? currentFlags ^ bitValue : currentFlags | bitValue;
    setFormData({ ...formData, flags: newFlags });
  };

  const isFlagSet = (bitValue) => {
    return (formData.flags & bitValue) !== 0;
  };

  const handleAddPhoto = () => {
    const photoUrl = photoInput.trim();
    if (!photoUrl) {
      alert('Введите URL фотографии');
      return;
    }
    if (formData.photos.length >= 5) {
      alert('Максимум 5 фотографий');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      photos: [...prev.photos, photoUrl],
    }));
    setPhotoInput('');
  };

  const handleRemovePhoto = (index) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  const handleAddProduct = () => {
    if (!selectedProductId) {
      alert('Выберите продукт');
      return;
    }
    if (selectedProductQty <= 0) {
      alert('Количество должно быть больше 0');
      return;
    }

    const alreadyAdded = formData.composition.some(
      (item) => item.productId === parseInt(selectedProductId)
    );
    if (alreadyAdded) {
      alert('Этот продукт уже добавлен в состав');
      return;
    }

    setFormData((prev) => ({
      ...prev,
      composition: [
        ...prev.composition,
        {
          productId: parseInt(selectedProductId),
          quantity: selectedProductQty,
        },
      ],
    }));

    setSelectedProductId('');
    setSelectedProductQty(100);
  };

  const handleRemoveProduct = (productId) => {
    setFormData((prev) => ({
      ...prev,
      composition: prev.composition.filter((item) => item.productId !== productId),
    }));
  };

  const handleUpdateProductQty = (productId, newQty) => {
    if (newQty <= 0) return;
    setFormData((prev) => ({
      ...prev,
      composition: prev.composition.map((item) =>
        item.productId === productId ? { ...item, quantity: newQty } : item
      ),
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    const { nameWithoutMacro } = extractCategoryFromName(formData.name);
    const normalizedName = nameWithoutMacro.trim();

    if (!normalizedName) {
      newErrors.name = 'Название обязательно';
    } else if (normalizedName.length < 2) {
      newErrors.name = 'Название должно содержать минимум 2 символа';
    }
    if (!formData.category) {
      newErrors.category = 'Категория обязательна';
    }
    if (formData.composition.length === 0) {
      newErrors.composition = 'Добавьте хотя бы один продукт';
    }
    if (formData.proteins < 0 || formData.fats < 0 || formData.carbs < 0) {
      newErrors.kbzu = 'БЖУ не может быть отрицательным';
    } else {
      const macrosSum = formData.proteins + formData.fats + formData.carbs;
      if (macrosSum > formData.portionSize) {
        newErrors.kbzu = `Сумма БЖУ (${macrosSum.toFixed(2)} г) не может быть больше размера порции (${formData.portionSize} г)`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const buildApiErrorMessage = (error) => {
    const data = error?.response?.data;
    if (!data) {
      return 'Ошибка при сохранении блюда';
    }

    if (data.errors && typeof data.errors === 'object') {
      const details = Object.entries(data.errors)
        .map(([field, messages]) => {
          const messageText = Array.isArray(messages) ? messages.join(', ') : String(messages);
          return `${field}: ${messageText}`;
        })
        .join(' | ');

      if (details) {
        return details;
      }
    }

    return data.message || data.title || 'Ошибка при сохранении блюда';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      // Извлекаем название без макроса
      const { nameWithoutMacro } = extractCategoryFromName(formData.name);
      const normalizedName = nameWithoutMacro.trim();
      const compositionToSend = formData.composition
        .map((item) => {
          if (!item.productId || !item.quantity) {
            return null;
          }

          return {
            productId: item.productId,
            quantity: item.quantity,
          };
        })
        .filter(Boolean);

      const dataToSend = {
        name: normalizedName,
        photos: Array.isArray(formData.photos) ? formData.photos : [],
        calories: formData.calories,
        proteins: formData.proteins,
        fats: formData.fats,
        carbs: formData.carbs,
        composition: compositionToSend,
        portionSize: formData.portionSize,
        category: convertCategoryToCode(formData.category),
        flags: convertNumberToFlags(formData.flags),
      };

      if (isEdit) {
        await dishService.updateDish(dishId, dataToSend);
        alert('Блюдо успешно обновлено');
      } else {
        await dishService.createDish(dataToSend);
        alert('Блюдо успешно создано');
      }
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      setErrors({
        general: buildApiErrorMessage(error),
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEdit) {
    return <div>Загрузка...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="dish-form">
      {errors.general && <div className="error-message">{errors.general}</div>}

      <div className="form-section">
        <h3>Основная информация</h3>

        <div className="form-group">
          <label htmlFor="name">
            Название блюда *
            <span className="hint">(макросы: !десерт, !первое, !второе, !напиток, !салат, !суп, !перекус)</span>
          </label>
          <input
            id="name"
            type="text"
            name="name"
            value={formData.name}
            onChange={handleNameChange}
            minLength={2}
            placeholder="Название блюда, может содержать макрос"
          />
          {errors.name && <span className="error">{errors.name}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="category">Категория *</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleCategoryChange}
            >
              <option value="">Выберите категорию</option>
              {DishCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && <span className="error">{errors.category}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="portionSize">Размер порции (г)</label>
            <input
              id="portionSize"
              type="number"
              name="portionSize"
              value={formData.portionSize}
              onChange={handleInputChange}
              min="1"
            />
          </div>
        </div>

        {isEdit && (
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="createdAt">Дата создания</label>
              <input id="createdAt" type="text" value={formatDateTime(formData.createdAt)} readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="updatedAt">Дата обновления</label>
              <input id="updatedAt" type="text" value={formatDateTime(formData.updatedAt)} readOnly />
            </div>
          </div>
        )}
      </div>

      <div className="form-section">
        <h3>Фотографии</h3>
        <div className="photo-input-group">
          <input
            type="text"
            value={photoInput}
            onChange={(e) => setPhotoInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddPhoto())}
            placeholder="URL фотографии"
          />
          <button type="button" onClick={handleAddPhoto} className="btn-add-photo">
            Добавить фото
          </button>
        </div>
        {formData.photos.length > 0 && (
          <div className="photo-list">
            {formData.photos.map((photo, idx) => (
              <div key={idx} className="photo-item">
                <img src={photo} alt={`Фото ${idx + 1}`} />
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(idx)}
                  className="btn-remove-photo"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="form-section">
        <h3>Состав блюда</h3>
        <div className="composition-input">
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
          >
            <option value="">Выберите продукт</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={selectedProductQty}
            onChange={(e) => setSelectedProductQty(parseFloat(e.target.value) || 1)}
            placeholder="Количество (г)"
          />
          <button type="button" onClick={handleAddProduct} className="btn-add-composition">
            Добавить в состав
          </button>
        </div>
        {errors.composition && <span className="error">{errors.composition}</span>}

        {formData.composition.length > 0 && (
          <table className="composition-table">
            <thead>
              <tr>
                <th>Продукт</th>
                <th>Количество (г)</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {formData.composition.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                return (
                  <tr key={item.productId}>
                    <td>{product?.name || 'Неизвестный продукт'}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          handleUpdateProductQty(item.productId, parseFloat(e.target.value) || 1)
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleRemoveProduct(item.productId)}
                        className="btn-remove-composition"
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="form-section">
        <h3>Питательная ценность</h3>
        {errors.kbzu && <span className="error">{errors.kbzu}</span>}

        <div className="kbzu-tools">
          <button
            type="button"
            className="btn-recalculate"
            onClick={calculateKBZU}
            disabled={calculatingKBZU || formData.composition.length === 0}
          >
            {calculatingKBZU ? 'Расчет...' : 'Пересчитать КБЖУ по составу'}
          </button>
          <div className="kbzu-hint">
            Авторасчет: {calculatedKBZU.calories} ккал | Б: {calculatedKBZU.proteins} г | Ж:{' '}
            {calculatedKBZU.fats} г | У: {calculatedKBZU.carbs} г
          </div>
        </div>

        <div className="kbzu-grid">
          <div className="form-group">
            <label htmlFor="calories">Калории (ккал)</label>
            <input
              id="calories"
              type="number"
              name="calories"
              value={formData.calories}
              onChange={handleInputChange}
              min="0"
              step="any"
            />
          </div>

          <div className="form-group">
            <label htmlFor="proteins">Белки (г)</label>
            <input
              id="proteins"
              type="number"
              name="proteins"
              value={formData.proteins}
              onChange={handleInputChange}
              min="0"
              step="any"
            />
          </div>

          <div className="form-group">
            <label htmlFor="fats">Жиры (г)</label>
            <input
              id="fats"
              type="number"
              name="fats"
              value={formData.fats}
              onChange={handleInputChange}
              min="0"
              step="any"
            />
          </div>

          <div className="form-group">
            <label htmlFor="carbs">Углеводы (г)</label>
            <input
              id="carbs"
              type="number"
              name="carbs"
              value={formData.carbs}
              onChange={handleInputChange}
              min="0"
              step="any"
            />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Дополнительные флаги</h3>
        <div className="flags-group">
          <label>
            <input
              type="checkbox"
              checked={isFlagSet(1)}
              onChange={() => handleFlagChange(1)}
              disabled={!availableFlags.vegan}
              title={!availableFlags.vegan ? 'Все продукты должны быть веганскими' : ''}
            />
            Веган {!availableFlags.vegan && '(недоступен)'}
          </label>

          <label>
            <input
              type="checkbox"
              checked={isFlagSet(2)}
              onChange={() => handleFlagChange(2)}
              disabled={!availableFlags.glutenFree}
              title={!availableFlags.glutenFree ? 'Все продукты должны быть без глютена' : ''}
            />
            Без глютена {!availableFlags.glutenFree && '(недоступен)'}
          </label>

          <label>
            <input
              type="checkbox"
              checked={isFlagSet(4)}
              onChange={() => handleFlagChange(4)}
              disabled={!availableFlags.sugarFree}
              title={!availableFlags.sugarFree ? 'Все продукты должны быть без сахара' : ''}
            />
            Без сахара {!availableFlags.sugarFree && '(недоступен)'}
          </label>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-submit" disabled={loading}>
          {loading ? 'Сохраняется...' : isEdit ? 'Обновить блюдо' : 'Создать блюдо'}
        </button>
        <button type="button" onClick={onCancel} className="btn-cancel">
          Отменить
        </button>
      </div>
    </form>
  );
}
