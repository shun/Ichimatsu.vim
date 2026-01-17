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
