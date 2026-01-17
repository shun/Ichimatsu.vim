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

" Redraw configuration (can be overridden by user)
if !exists('g:ichimatsu_config')
  let g:ichimatsu_config = {}
endif

" Set default values if not specified
let g:ichimatsu_config = extend({
      \ 'redraw_debounce': 50,
      \ 'redraw_threshold': 5,
      \ }, g:ichimatsu_config, 'keep')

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
