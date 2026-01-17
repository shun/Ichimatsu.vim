" plugin/ichimatsu.vim - Command definitions for ichimatsu.vim

if exists('g:loaded_ichimatsu')
  finish
endif
let g:loaded_ichimatsu = 1

let s:save_cpo = &cpo
set cpo&vim

" Default log file (can be overridden by user)
if !exists('g:ichimatsu_log_file')
  let g:ichimatsu_log_file = '/tmp/ichimatsu/ichimatsu.jsonl'
endif

" Redraw debounce time in milliseconds (default: 50ms)
if !exists('g:ichimatsu_redraw_debounce')
  let g:ichimatsu_redraw_debounce = 50
endif

" Redraw trigger threshold in lines (default: 5 lines)
if !exists('g:ichimatsu_redraw_threshold')
  let g:ichimatsu_redraw_threshold = 5
endif

" Commands
command! IchimatsuEnable call ichimatsu#enable()
command! IchimatsuDisable call ichimatsu#disable()
command! IchimatsuToggle call ichimatsu#toggle()
command! IchimatsuRedraw call ichimatsu#redraw()
command! IchimatsuInfo call ichimatsu#info()

" Debug commands
command! IchimatsuDebugLogFile call ichimatsu#debug_log_file()

let &cpo = s:save_cpo
unlet s:save_cpo
