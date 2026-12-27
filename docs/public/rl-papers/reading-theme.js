// Use the same preference as the VitePress pages.
(() => {
  const key = 'vitepress-theme-appearance'
  const page = document.documentElement
  const light = () => page.classList.contains('light')
  function apply(value) {
    page.classList.toggle('light', value === 'light' ||
        (value === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches))
  }
  try { apply(localStorage.getItem(key)) } catch {}
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.createElement('button')
    button.id = 'theme-switch'
    button.type = 'button'
    function label(){ button.textContent = light() ? '切换深色' : '切换浅色' }
    label()
    button.onclick = () => {
      const value = light() ? 'dark' : 'light'
      apply(value)
      try { localStorage.setItem(key,value) } catch {}
      label()
    }
    document.querySelector('.downloads').append(button)
    window.addEventListener('storage',event => {
      if (event.key === key) { apply(event.newValue); label() }
    })
  })
})()
