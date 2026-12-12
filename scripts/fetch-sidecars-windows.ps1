#!/usr/bin/env pwsh
# Windows ships FFmpeg and FFprobe as sidecars. Cargo links whisper.cpp into MediaChef.
$ErrorActionPreference = 'Stop' PowerShell превращает любую строчку в
# stderr в terminating error, и безобидное предупреждение cmake уронило бы шаг.
# Поэтому вывод cmake идёт прямо в лог джобы (в bash-близнецах он в файле, а тут
# читать его всё равно негде, кроме этого же лога), а код возврата проверяется
# руками через $LASTEXITCODE.
$ErrorActionPreference = 'Stop'
# Set-Location меняет каталог ТОЛЬКО для командлетов PowerShell; .NET-методы
# ([IO.File]::…) продолжают смотреть в рабочий каталог процесса. Поэтому и
# CurrentDirectory выставляется руками, и все пути ниже — абсолютные: иначе
# запуск скрипта не из корня репозитория ронял бы проверки PE на «файл не найден».
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Repo
[Environment]::CurrentDirectory = $Repo

$Triple = 'x86_64-pc-windows-msvc'
$Out = Join-Path $Repo 'app/src-tauri/binaries'

# ---------------------------------------------------------------- ПИНЫ --------
# Меняются только сознательно: подняли версию — обновили ВСЕ sha (архива и двух
# .exe внутри) и NOTICE.md. Плавающих ссылок здесь быть не должно: у BtbN есть
# релиз с тегом latest и ассеты, у которых вместо версии в имени стоят «master»
# и «latest», — под теми же адресами лежит меняющееся содержимое. Брать только
# versioned-релиз autobuild-ГГГГ-ММ-ДД-ЧЧ-ММ, и только месячный (последний день
# месяца): дневные BtbN удаляет недели через две — см. linux-скрипт. Релиз и
# версия те же, что у linux-скрипта: одна поставка ffmpeg на две платформы.
$BtbnTag = 'autobuild-2026-08-31-13-27'
$FfmpegVersion = 'n9.0.1-11-ge47273f4d9'
$FfmpegArchive = "ffmpeg-$FfmpegVersion-win64-gpl-9.0.zip"
$FfmpegArchiveUrl = "https://github.com/BtbN/FFmpeg-Builds/releases/download/$BtbnTag/$FfmpegArchive"
$FfmpegArchiveSha = 'ec9db2cda1f5894ab95446076ad8bf49379db4b53c02e778ad3b49adf91fec83'
$FfmpegBinSha = 'daeea959fd6a400eec29bf1ede560962e92546ec31fe5f60ccdc076a4c3db3fa'
$FfprobeBinSha = 'fe3a94d2b2899191234870d95e85fd2bcc9c0cee830e7d8d78fcea8a2375155f'



# Проверка платформы через $env:OS, а не через $IsWindows: последний существует
# только в PowerShell Core (6+), и под Windows PowerShell 5.1 скрипт отказался бы
# работать на совершенно правильной машине.
if ($env:OS -ne 'Windows_NT' -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64') {
  throw "этот скрипт — для windows x86_64 (тут $env:OS/$env:PROCESSOR_ARCHITECTURE); на других платформах сайдкары берут scripts/fetch-sidecars.sh (mac) и scripts/fetch-sidecars-linux.sh"
}
foreach ($tool in 'curl.exe') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "нужен $tool" }
}
# Именно этот tar, а не любой из PATH: bsdtar из System32 читает zip, GNU tar из
# Git for Windows — нет. Есть в Windows начиная с 10/1803 и во всех образах
# windows-latest.
$BsdTar = Join-Path $env:SystemRoot 'System32/tar.exe'
if (-not (Test-Path $BsdTar)) { throw "нет $BsdTar (bsdtar) — им распаковывается zip с ffmpeg" }

New-Item -ItemType Directory -Force -Path $Out | Out-Null
$Work = Join-Path ([IO.Path]::GetTempPath()) 'mediachef-sidecars'
New-Item -ItemType Directory -Force -Path $Work | Out-Null
$Summary = @()   # строки таблицы: имя|версия|состояние

function Sha256Of([string]$Path) {
  (Get-FileHash -Path $Path -Algorithm SHA256).Hash.ToLower()
}

function Assert-Pe([string]$Path) {
  $head = [byte[]]::new(2)
  $fs = [IO.File]::OpenRead($Path)
  try { $read = $fs.Read($head, 0, 2) } finally { $fs.Dispose() }
  if ($read -ne 2 -or $head[0] -ne 0x4D -or $head[1] -ne 0x5A) {
    throw "$Path не PE-бинарник (пустая заглушка? обрезанная скачка?)"
  }
}
# Скачать один пиненый zip (внутри и ffmpeg.exe, и ffprobe.exe), проверить его
# sha, распаковать, проверить sha каждого .exe, положить в $Out.
function Install-FfmpegPair {
  $destFfmpeg = Join-Path $Out "ffmpeg-$Triple.exe"
  $destFfprobe = Join-Path $Out "ffprobe-$Triple.exe"
  if ((Test-Path $destFfmpeg) -and (Sha256Of $destFfmpeg) -eq $FfmpegBinSha -and
      (Test-Path $destFfprobe) -and (Sha256Of $destFfprobe) -eq $FfprobeBinSha) {
    $script:Summary += "ffmpeg|$FfmpegVersion|sha OK (уже на месте)"
    $script:Summary += "ffprobe|$FfmpegVersion|sha OK (уже на месте)"
    return
  }

  # Состояние для таблицы считаем по факту: архив с прошлого запуска с верной
  # sha распаковываем молча, но и не выдаём за скачанный.
  $archive = Join-Path $Work $FfmpegArchive
  $state = 'скачан'
  if ((Test-Path $archive) -and (Sha256Of $archive) -eq $FfmpegArchiveSha) {
    $state = 'из кэша архивов'
  } else {
    Write-Host "==> качаю ffmpeg $FfmpegVersion (BtbN $BtbnTag, win64-gpl)"
    curl.exe -fSL --retry 3 --connect-timeout 20 -o "$archive.part" $FfmpegArchiveUrl
    # Код возврата проверяется руками у каждой native-команды: в pwsh 7.4+
    # ненулевой код и сам бросил бы исключение ($PSNativeCommandUseErrorAction-
    # Preference), но на 7.2/7.3 — нет, а сообщение здесь понятнее в любом случае.
    if ($LASTEXITCODE -ne 0) { throw "curl не смог скачать $FfmpegArchiveUrl (код $LASTEXITCODE)" }
    Move-Item -Force "$archive.part" $archive
    $got = Sha256Of $archive
    if ($got -ne $FfmpegArchiveSha) {
      throw "$FfmpegArchive`: sha256 не совпала!`n  ждали $FfmpegArchiveSha`n  вышло $got"
    }
  }

  # Внутри архива всё лежит в каталоге с именем сборки. Достаём ровно два файла
  # из трёх (ffplay не нужен): Expand-Archive распаковал бы все 435МБ чистым
  # .NET-ом ради тех же двух. tar.exe из System32 — это bsdtar, он читает zip и
  # умеет отбор членов, тот же приём, что в linux-скрипте. Путь абсолютный
  # СОЗНАТЕЛЬНО: на раннере в PATH есть ещё GNU tar из Git for Windows, а он zip
  # не открывает вовсе.
  $un = Join-Path $Work 'unzip-win-ffmpeg'
  if (Test-Path $un) { Remove-Item -Recurse -Force $un }
  New-Item -ItemType Directory -Force -Path $un | Out-Null
  $root = [IO.Path]::GetFileNameWithoutExtension($FfmpegArchive)
  # --strip-components=2 снимает каталог сборки и bin/, оставляя два .exe.
  & $BsdTar -xf $archive -C $un --strip-components=2 "$root/bin/ffmpeg.exe" "$root/bin/ffprobe.exe"
  if ($LASTEXITCODE -ne 0) { throw "$BsdTar не распаковал $FfmpegArchive (код $LASTEXITCODE)" }

  # Список — из хэштаблиц, а не из вложенных массивов: массив массивов PowerShell
  # норовит расплющить, а хэштаблица остаётся одним элементом при любом раскладе.
  $tools = @(
    @{ Name = 'ffmpeg'; Sha = $FfmpegBinSha; Dest = $destFfmpeg },
    @{ Name = 'ffprobe'; Sha = $FfprobeBinSha; Dest = $destFfprobe }
  )
  foreach ($tool in $tools) {
    $src = Join-Path $un "$($tool.Name).exe"
    if (-not (Test-Path $src)) { throw "в $FfmpegArchive нет bin/$($tool.Name).exe" }
    $got = Sha256Of $src
    if ($got -ne $tool.Sha) { throw "$($tool.Name).exe (из архива): sha256 не совпала! ждали $($tool.Sha), вышло $got" }
    Move-Item -Force $src $tool.Dest
    $script:Summary += "$($tool.Name)|$FfmpegVersion|sha OK ($state)"
  }
}

Install-FfmpegPair

$ffmpegExe = Join-Path $Out "ffmpeg-$Triple.exe"
$ffprobeExe = Join-Path $Out "ffprobe-$Triple.exe"
foreach ($exe in $ffmpegExe, $ffprobeExe) {
  # Бита «исполняемый» в windows нет, так что проверяем то, что проверяет
  # locate.rs: файл на месте и не нулевой.
  if (-not (Test-Path $exe) -or (Get-Item $exe).Length -eq 0) { throw "$exe отсутствует или пустой" }
  Assert-Pe $exe
}
& $ffmpegExe -version > $null
if ($LASTEXITCODE -ne 0) { throw "ffmpeg -version вернул $LASTEXITCODE" }
& $ffprobeExe -version > $null
if ($LASTEXITCODE -ne 0) { throw "ffprobe -version вернул $LASTEXITCODE" }

# Заголовки латиницей — как в bash-близнецах, чтобы таблицы трёх платформ
# выглядели одинаково. Русский текст — только в последней колонке.
'{0,-12} {1,-24} {2}' -f 'BINARY', 'VERSION', 'STATE'
foreach ($row in $Summary) {
  $n, $v, $s = $row -split '\|'
  '{0,-12} {1,-24} {2}' -f $n, $v, $s
}
Write-Host ''
Write-Host "готово: $Out (запускаются, tauri externalBin подхватит их при сборке nsis)"
