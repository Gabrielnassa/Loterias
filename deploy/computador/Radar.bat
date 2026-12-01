@echo off
rem Radar Loterico no seu computador: dois cliques abrem o menu (o Docker Desktop precisa estar aberto).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0radar.ps1" %*
