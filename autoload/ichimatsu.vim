" autoload/ichimatsu.vim - Core functions for ichimatsu.vim

let s:save_cpo = &cpo
set cpo&vim

" Initialize plugin
function! ichimatsu#init() abort
  if !ichimatsu#_check_denops()
    return
  endif
  
  " Get config
  let l:config = {}
  
  " Set log file from config
  if has_key(g:ichimatsu_config, 'log_file')
    let l:config.logFile = expand(g:ichimatsu_config.log_file)
  endif
  
  " Initialize denops plugin
  if !empty(l:config)
    call denops#notify('ichimatsu', 'init', [l:config])
  endif
endfunction

" Check if denops is available
function! ichimatsu#_check_denops() abort
  " Check if denops plugin exists
  if !exists('g:loaded_denops')
    " Try to load denops
    runtime plugin/denops.vim
  endif
  
  if !exists('*denops#plugin#is_loaded')
    echoerr 'ichimatsu.vim requires denops.vim. Please ensure denops.vim is in runtimepath.'
    return v:false
  endif
  return v:true
endfunction

" Wait for denops to load
function! ichimatsu#_wait_load() abort
  if !ichimatsu#_check_denops()
    return v:false
  endif
  
  " Initialize on first load (before checking is_loaded)
  if !exists('s:initialized')
    let s:initialized = v:true
    
    if !denops#plugin#is_loaded('ichimatsu')
      call denops#plugin#wait('ichimatsu')
    endif
    
    call ichimatsu#init()
  endif
  
  return v:true
endfunction

" Enable CSV view
function! ichimatsu#enable() abort
  if !ichimatsu#_wait_load()
    return
  endif
  
  let l:bufnr = bufnr('%')
  let l:filepath = expand('%:p')
  
  if empty(l:filepath)
    echoerr 'ichimatsu: No file associated with buffer'
    return
  endif
  
  " Save original content
  let b:ichimatsu_original = getline(1, '$')
  let b:ichimatsu_enabled = v:true
  let b:ichimatsu_filepath = l:filepath
  
  try
    " Get info and formatted lines from denops
    let l:result = denops#request('ichimatsu', 'enable', [l:bufnr, l:filepath])
    let l:lines = l:result.lines
    let l:totalLines = l:result.totalLines
    
    " Store total lines for redraw
    let b:ichimatsu_total_lines = l:totalLines
    
    " Create buffer with correct size (fill with empty lines)
    let l:emptyLines = repeat([''], l:totalLines)
    call setline(1, l:emptyLines)
    
    " Set visible lines
    call setline(1, l:lines)
    
    " Set buffer options
    setlocal nomodifiable
    setlocal buftype=nowrite
    
    " Setup auto-redraw on scroll
    augroup ichimatsu_redraw
      autocmd! * <buffer>
      autocmd CursorMoved <buffer> call ichimatsu#_auto_redraw()
    augroup END
    
    let b:ichimatsu_last_range = [1, len(l:lines)]
    echo 'ichimatsu: CSV view enabled'
  catch
    let b:ichimatsu_enabled = v:false
    echoerr 'ichimatsu: Failed to enable - ' . v:exception
  endtry
endfunction

" Disable CSV view
function! ichimatsu#disable() abort
  if !exists('b:ichimatsu_enabled') || !b:ichimatsu_enabled
    return
  endif
  
  let l:bufnr = bufnr('%')
  
  " Restore original content
  if exists('b:ichimatsu_original')
    setlocal modifiable
    setlocal buftype=
    call setline(1, b:ichimatsu_original)
    
    " Delete extra lines
    let l:line_count = line('$')
    if l:line_count > len(b:ichimatsu_original)
      execute (len(b:ichimatsu_original) + 1) . ',$delete'
    endif
  endif
  
  " Clean up
  call denops#notify('ichimatsu', 'disable', [l:bufnr])
  
  unlet! b:ichimatsu_enabled
  unlet! b:ichimatsu_original
  unlet! b:ichimatsu_filepath
  
  echo 'ichimatsu: CSV view disabled'
endfunction

" Toggle CSV view
function! ichimatsu#toggle() abort
  if exists('b:ichimatsu_enabled') && b:ichimatsu_enabled
    call ichimatsu#disable()
  else
    call ichimatsu#enable()
  endif
endfunction

" Redraw CSV view with differential updates
function! ichimatsu#redraw() abort
  if !exists('b:ichimatsu_enabled') || !b:ichimatsu_enabled
    return
  endif
  
  let l:bufnr = bufnr('%')
  let l:topline = line('w0')
  let l:botline = line('w$')
  let l:current_range = [l:topline, l:botline]
  
  " Check if range changed
  if exists('b:ichimatsu_last_range') && b:ichimatsu_last_range == l:current_range
    return
  endif
  
  try
    let l:result = denops#request('ichimatsu', 'redrawRange', [l:bufnr, l:topline, l:botline])
    let l:lines = l:result.lines
    let l:start = l:result.startLine
    
    let l:save_lazyredraw = &lazyredraw
    set lazyredraw
    setlocal modifiable
    call setline(l:start, l:lines)
    setlocal nomodifiable
    let &lazyredraw = l:save_lazyredraw
    redraw
    
    let b:ichimatsu_last_range = l:current_range
  catch
    echoerr 'ichimatsu: Failed to redraw - ' . v:exception
  endtry
endfunction

" Auto-redraw on cursor movement (throttled with timer)
function! ichimatsu#_auto_redraw() abort
  if !exists('b:ichimatsu_enabled') || !b:ichimatsu_enabled
    return
  endif
  
  " Cancel pending timer
  if exists('b:ichimatsu_redraw_timer')
    call timer_stop(b:ichimatsu_redraw_timer)
  endif
  
  " Debounce: wait for configured time after last movement
  let l:debounce = get(g:ichimatsu_config, 'redraw_debounce', 50)
  let b:ichimatsu_redraw_timer = timer_start(l:debounce, {-> ichimatsu#_do_redraw()})
endfunction

function! ichimatsu#_do_redraw() abort
  if !exists('b:ichimatsu_enabled') || !b:ichimatsu_enabled
    return
  endif
  
  " Only redraw if window position changed significantly
  let l:current_top = line('w0')
  if !exists('b:ichimatsu_last_top')
    let b:ichimatsu_last_top = l:current_top
    return
  endif
  
  let l:diff = abs(l:current_top - b:ichimatsu_last_top)
  let l:threshold = get(g:ichimatsu_config, 'redraw_threshold', 5)
  if l:diff >= l:threshold
    let b:ichimatsu_last_top = l:current_top
    call ichimatsu#redraw()
  endif
endfunction

" Show buffer info
function! ichimatsu#info() abort
  if !ichimatsu#_wait_load()
    return
  endif
  
  let l:bufnr = bufnr('%')
  let l:info = denops#request('ichimatsu', 'info', [l:bufnr])
  
  if !l:info.enabled
    echo 'ichimatsu: Not enabled for this buffer'
    return
  endif
  
  echo 'ichimatsu: CSV View Info'
  echo '  File: ' . l:info.filepath
  echo '  Lines: ' . l:info.totalLines
  echo '  Size: ' . l:info.fileSize . ' bytes'
  echo '  Encoding: ' . l:info.encoding
endfunction

" Show log file path
function! ichimatsu#debug_log_file() abort
  if !ichimatsu#_wait_load()
    return
  endif
  
  let l:path = denops#request('ichimatsu', 'debugGetLogFile', [])
  
  if empty(l:path)
    echo 'ichimatsu: No log file configured'
    echo 'Set g:ichimatsu_log_file in your vimrc'
  else
    echo 'ichimatsu: Log file: ' . l:path
    echo 'Open with: :e ' . l:path
  endif
endfunction

let &cpo = s:save_cpo
unlet s:save_cpo
