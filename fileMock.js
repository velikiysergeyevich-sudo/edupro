// Мок файлов для Jest тестов в EduPro LMS
// Используется для мокирования файлов изображений, стилей и других ресурсов

// Мок для файлов изображений
module.exports = {
  // Возвращаем путь к файлу как строку
  __esModule: true,
  default: 'test-file-stub',
  // Также предоставляем mock-объект с метаданными
  src: 'test-file-stub',
  height: 24,
  width: 24,
  blurDataURL: 'data:image/jpeg;base64,...', // Заглушка для Next.js Image
};

// Дополнительные моки для модулей
module.exports = {
  // Мок для модуля изображения
  src: 'test-file-stub',
  height: 24,
  width: 24,
  blurDataURL: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=', // Заглушка для Next.js Image
};