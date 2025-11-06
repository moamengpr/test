import { initializeDatabase } from '@/lib/db/database';

// تهيئة قاعدة البيانات عند بدء التطبيق
try {
  initializeDatabase();
  console.log('✅ Database initialized successfully');
} catch (error) {
  console.error('❌ Database initialization error:', error);
}

export {};
