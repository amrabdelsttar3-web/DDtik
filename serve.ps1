Add-Type -AssemblyName System.Web
$listener = New-Object System.Net.HttpListener
$port = 8000
$prefix = "http://localhost:$port/"
$listener.Prefixes.Add($prefix)
try {
    $listener.Start()
    Write-Host "Server started at $prefix"
} catch {
    Write-Error $_
    exit 1
}

function Get-ContentType($path) {
    switch ([System.IO.Path]::GetExtension($path).ToLower()) {
        '.html' { 'text/html; charset=utf-8' }
        '.css'  { 'text/css' }
        '.js'   { 'application/javascript' }
        '.svg'  { 'image/svg+xml' }
        '.png'  { 'image/png' }
        '.jpg'  { 'image/jpeg' }
        '.jpeg' { 'image/jpeg' }
        default { 'application/octet-stream' }
    }
}

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $path = [System.Web.HttpUtility]::UrlDecode($request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrEmpty($path)) { $path = 'index.html' }
    $fsPath = Join-Path $PWD $path
    if (Test-Path $fsPath -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($fsPath)
        $context.Response.ContentType = Get-ContentType $fsPath
        $context.Response.StatusCode = 200
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
        $context.Response.StatusCode = 404
        $msg = "Not Found"
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($msg)
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    $context.Response.Close()
}
