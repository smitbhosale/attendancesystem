rmdir /s /q ..\static
mkdir ..\static
xcopy /e /i /q /y dist\* ..\static\
