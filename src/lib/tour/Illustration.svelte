<script lang="ts">
  import { chapters } from './chapters'
  import { when, type Preview, type PreviewPage } from './preview.svelte'

  interface Props {
    scene: number
    canDraw: boolean
    shot: number
    tracked: number
    preview: Preview
    onActivate: () => void
  }
  let { scene, canDraw, shot, tracked, preview, onActivate }: Props = $props()
  const current = $derived(chapters[scene])
  const action = $derived(!canDraw && current.id === 'jobs' ? 'View job in the demo'
    : !canDraw && current.id === 'progress' ? 'View progress in the demo' : current.action)
  const order = [2, 1, 0]
  const badge = $derived.by((): [string, string, string, PreviewPage] => {
    const task = preview.jobs[0].task!
    switch (current.id) {
      case 'listings': return ['Job description', 'View details', 'book', 'listing']
      case 'files': return ['Cover letter', 'How to attach', 'mail', 'letter']
      case 'follow-up': return [task.done ? 'Follow-up done' : task.action, task.done ? 'Review task' : when(task.due).replace(' at ', ' · '), 'timer', 'plan']
      case 'progress': return [`${preview.sent} sent · ${preview.saved} saved`, 'View by stage', 'counts', 'index']
      default: return ['Applications', tracked ? `${tracked} tracked` : 'View details', tracked ? 'check' : 'send', 'listing']
    }
  })
</script>

<div class="artbox">
  <button id="picture" aria-label={action} aria-describedby={canDraw ? 'description' : undefined} onclick={onActivate}>
    <span class="scene" class:on={scene === 0}>
      <img src="/art/tour/night.webp" width="720" height="576" fetchpriority="high" alt="" />
      <img id="hole" src="/art/tour/hole.webp" width="312" height="312" alt="" hidden />
      <canvas id="storm" width="1440" height="1152"></canvas>
    </span>
    <span class="scene" class:on={scene === 1}>
      <img src="/art/tour/room.webp" width="960" height="768" alt="" />
      <canvas id="desk" width="1440" height="1152"></canvas>
    </span>
    <span class="scene" class:on={scene === 2}>
      <img src="/art/tour/files.webp" width="960" height="768" alt="" />
      <img src="/art/tour/fold.webp" class="sheet-plane" alt="" />
      <span class="lamp"></span>
    </span>
    <span class="scene" class:on={scene === 3}>
      <img src="/art/tour/window.webp" width="960" height="768" alt="" />
      <canvas id="birds" width="1440" height="1152"></canvas>
    </span>
    <span class="scene" class:on={scene === 4}>
      <img src="/art/tour/light.webp" width="960" height="768" alt="" />
      <canvas id="sunlight" width="1440" height="1152"></canvas>
      <img src="/art/tour/rim.webp" class="skyline" alt="" />
      <canvas id="glint" width="1440" height="1152"></canvas>
    </span>
  </button>
  <span class="sr" id="description">{chapters[scene].description}</span>
  <button id="kept" aria-haspopup="dialog" title="{badge[0]} · {badge[1]}"
    onclick={() => preview.open(badge[3], scene === 0 ? order[shot % 3] : 0)}>
    <span class="seal"><svg aria-hidden="true"><use href="#{badge[2]}" /></svg></span>
    <span class="caption"><b id="name">{badge[0]}</b><span id="state">{badge[1]}</span></span>
    <svg aria-hidden="true" class="external"><use href="#arrow" /></svg>
    <span class="sr"> in the demo</span>
  </button>
  <canvas id="passage" width="1440" height="1152" aria-hidden="true"></canvas>
  <canvas id="echo" width="1440" height="1152" aria-hidden="true"></canvas>
  {#each order as index}
    <button class="plane-hit" hidden title="{preview.jobs[index].company} in the demo"
      aria-label="Open {preview.jobs[index].company} in the demo" aria-haspopup="dialog"
      onclick={() => preview.open('listing', index)}></button>
  {/each}
</div>
