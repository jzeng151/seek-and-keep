<script lang="ts">
  import { onMount } from 'svelte'
  import type { AuthStore } from '../stores/auth.svelte'
  import { chapters } from '../tour/chapters'
  import { mountTour } from '../tour/motion'
  import { Preview } from '../tour/preview.svelte'
  import Illustration from '../tour/Illustration.svelte'
  import PreviewDialog from '../tour/PreviewDialog.svelte'
  import Symbols from '../tour/Symbols.svelte'
  import LoginPage from './LoginPage.svelte'
  import '../tour/tour.css'

  let { auth }: { auth?: AuthStore } = $props()
  let mode = $state<'signin' | 'signup' | null>(null)
  const preview = new Preview()
  let root: HTMLDivElement
  let controller: ReturnType<typeof mountTour> | undefined
  let canDraw = $state(true)
  let scene = $state(0)
  let paused = $state(false)
  let shot = $state(0)
  let tracked = $state(0)
  const current = $derived(chapters[scene])
  const last = $derived(scene === chapters.length - 1)
  const motionLabel = $derived(paused ? 'Play motion' : 'Pause motion')
  const overlay = $derived(!!mode || !!preview.target)

  // Keep links from the previous landing page and the downloadable tour usable.
  onMount(() => {
    const id = location.hash.slice(1)
    if (auth?.error) mode = 'signin'
    if (id === 'signup' || id === 'signin') {
      if (!auth?.error) mode = id
      history.replaceState(history.state, '', location.pathname + location.search)
    } else if (id === 'faq' && !mode) preview.open('faq')
    scene = Math.max(0, chapters.findIndex(chapter => chapter.links.some(link => link === id)))
    if (!window.matchMedia) {
      canDraw = false
      paused = true
      return
    }
    controller = mountTour(root, {
      chapter: index => scene = index,
      motion: stopped => paused = stopped,
      flight: (index, count) => { shot = index; tracked = count },
    }, scene)
    canDraw = controller.canDraw
    if (overlay) controller.suspend(true)
    return () => controller?.destroy()
  })

  $effect(() => {
    const open = overlay
    controller?.suspend(open)
  })

  function select(index: number) {
    if (controller) controller.select(index)
    else scene = index
  }

  function activate(artwork: boolean) {
    const target = artwork ? current.artTarget : current.optionTarget
    if (target === 'signup') mode = 'signup'
    else if (target === 'replay') canDraw ? select(scene) : preview.open('index')
    else if (target === 'throw') canDraw ? controller?.tap() : preview.open('listing')
    else preview.open(target)
  }

  function close() {
    mode = null
    if (auth) auth.error = null
  }
</script>

<svelte:head><title>Seek and Keep · Job application tracker</title></svelte:head>

{#snippet icon(name: string)}<svg aria-hidden="true"><use href="#{name}" /></svg>{/snippet}

<div class="tour" bind:this={root} class:still={paused} data-scene={scene} style:--intervals={chapters.length - 1}>
  <Symbols />
  <div class="scroll-track">
    <div class="viewport">
      <div class="page">
        <header>
          <div class="id">
            <div class="word">{@render icon('mark')}Seek and Keep</div>
            <span>Job application tracker</span>
          </div>
          <div class="utility">
            <button id="motion" hidden={!canDraw} aria-label={motionLabel} title={motionLabel} onclick={() => controller?.toggle()}>
              {@render icon(paused ? 'play' : 'pause')}
            </button>
            <button id="signin" aria-haspopup="dialog" onclick={() => mode = 'signin'}>Sign in</button>
            <button id="signup" aria-haspopup="dialog" onclick={() => mode = 'signup'}>Sign up {@render icon('arrow')}</button>
          </div>
        </header>
        <main aria-label="How Seek and Keep works">
          <div class="stage">
            <section class="copy" aria-labelledby="title">
              <h1 id="title" tabindex="-1" aria-live="polite" aria-atomic="true"><span>{current.title[0]}</span> <span>{current.title[1]}</span></h1>
              <p id="text">{current.text}</p>
              <div class="actions">
                <button id="next" aria-haspopup={last ? 'dialog' : undefined}
                  onclick={() => last ? preview.open('index') : select(scene + 1)}>
                  {current.next} {@render icon(last ? 'arrow' : 'down')}
                </button>
                <button id="option" aria-haspopup={scene || !canDraw ? 'dialog' : undefined} onclick={() => activate(false)}>
                  {@render icon(current.symbol)}{!canDraw && current.id === 'jobs' ? 'View job' : current.option}
                </button>
              </div>
            </section>
            <Illustration {scene} {canDraw} {shot} {tracked} {preview} onActivate={() => activate(true)} />
          </div>
          <nav aria-label="Tracker features" id="chapters">
            <div class="line" aria-hidden="true"><i></i></div>
            {#each chapters as chapter, i}
              <button data-step={i} class:past={i < scene} aria-current={i === scene ? 'step' : undefined} onclick={() => select(i)}>
                <span>{@render icon(chapter.icon)}</span>{chapter.name}
              </button>
            {/each}
          </nav>
        </main>
        <div class="sr" role="status" id="live"></div>
      </div>
    </div>
    <div class="travel" aria-hidden="true"></div>
  </div>
  {#if preview.target}<PreviewDialog {preview} />{/if}
</div>

{#if mode}
  <LoginPage initialMode={mode} onClose={close} error={auth?.error ?? null} configured={!!auth}
    onGoogle={() => auth?.signInWithGoogle()}
    onSignIn={(email, password) => auth?.signInWithPassword(email, password)}
    onSignUp={(email, password) => auth?.signUpWithPassword(email, password)}
    onSwitch={() => { if (auth) auth.error = null }}
  />
{/if}
