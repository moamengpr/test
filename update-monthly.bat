@echo off
echo ====================================
echo بدء تحديث المديونيات الشهرية
echo ====================================
echo التاريخ: %date%
echo الوقت: %time%
echo.

cd /d %~dp0
node scripts/update-monthly-debts.js > logs/monthly-update-%date:~-4%-%date:~3,2%.log 2>&1

echo.
echo تم الانتهاء من التحديث
echo تم حفظ السجل في مجلد logs
pause