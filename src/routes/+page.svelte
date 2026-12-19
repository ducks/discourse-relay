<script>
  import { onMount } from "svelte";
  import House from "@lucide/svelte/icons/house";
  import Flame from "@lucide/svelte/icons/flame";
  import ArrowBigUp from "@lucide/svelte/icons/arrow-big-up";
  import MessageCircle from "@lucide/svelte/icons/message-circle";
  import Bookmark from "@lucide/svelte/icons/bookmark";
  import Share from "@lucide/svelte/icons/share";
  import Search from "@lucide/svelte/icons/search";
  import Plus from "@lucide/svelte/icons/plus";
  import Mountain from "@lucide/svelte/icons/mountain";
  import Aperture from "@lucide/svelte/icons/aperture";
  import Server from "@lucide/svelte/icons/server";
  import Palette from "@lucide/svelte/icons/palette";
  import Hash from "@lucide/svelte/icons/hash";
  import X from "@lucide/svelte/icons/x";
  import Radio from "@lucide/svelte/icons/radio";
  import Layers from "@lucide/svelte/icons/layers";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import ChevronRight from "@lucide/svelte/icons/chevron-right";
  import Menu from "@lucide/svelte/icons/menu";
  import Clock from "@lucide/svelte/icons/clock";
  import Trophy from "@lucide/svelte/icons/trophy";
  import Check from "@lucide/svelte/icons/check";
  import Range from "../Range.svelte";
  import { createClient } from "../client.js";
  import "../theme.css";
  const forum = createClient(new URL("/forum/", location.href), {
    versionedEvents: true,
  });
  const original = import.meta.env.VITE_ORIGINAL || "http://localhost:3063";
  const icons = {
    Outdoors: Mountain,
    Photography: Aperture,
    Homelab: Server,
    Design: Palette,
  };
  let user,
    loginRequired = false,
    localLoginEnabled = false,
    categories = [],
    items = [],
    current,
    term = "",
    category = 0,
    sort = "Hot",
    savedOnly = false,
    menu = false;
  let saved = JSON.parse(localStorage.getItem("relay-saved") || "[]");
  let error = "",
    busy = false,
    live = false,
    ready = false,
    modal = "",
    login = "",
    password = "",
    challenge,
    code = "",
    method = 1,
    body = "",
    title = "",
    dest,
    topicStarted,
    replyStarted,
    replyTo,
    comment = "",
    notice = "",
    timer;
  const feedPath = "api/topic-summaries";
  let nextPage,
    loadedPages = 0;
  function fetchPage(url) {
    // Keep the local proxy and credentials on the configured forum origin.
    return forum.request(
      feedPath + (url ? new URL(url, location.href).search : ""),
    );
  }
  function unpack({ id, attributes }) {
    return { id: Number(id), ...attributes };
  }
  async function loadReplies(view) {
    // Relationship cursors also apply to the related post collection.
    const query = new URL(view.next, location.href).search;
    const page = await forum.request(
      "api/discussions/" + view.id + "/posts" + query,
    );
    const known = new Set(view.posts.map((post) => post.id));
    return {
      ...view,
      posts: [
        ...view.posts,
        ...page.data.map(unpack).filter((post) => !known.has(post.id)),
      ],
      next: page.links?.next,
      pages: view.pages + 1,
    };
  }
  async function moreReplies() {
    const view = current;
    const updated = await loadReplies(view);
    if (current === view) current = updated;
  }
  function threadCard(view) {
    const first = view.posts[0];
    return {
      ...view,
      firstPostId: first.id,
      authorId: first.userId,
      username: first.username,
      excerpt: text(first.cooked),
      opLiked: first.liked,
      opLikeCount: first.likeCount,
    };
  }
  async function more() {
    if (limit >= visible.length && nextPage) {
      const url = nextPage;
      const version = epoch;
      const page = await fetchPage(url);
      if (nextPage !== url || version !== epoch) return;
      const known = new Set(items.map((item) => item.id));
      items = [
        ...items,
        ...page.data.map(unpack).filter((item) => !known.has(item.id)),
      ];
      nextPage = page.links?.next;
      loadedPages++;
    }
    limit += 6;
  }
  let stop,
    epoch = 0,
    limit = 6;
  const age = (date) => {
    const minutes = Math.max(
      0,
      Math.floor((Date.now() - Date.parse(date)) / 60000),
    );
    return minutes < 1
      ? "just now"
      : minutes < 60
        ? minutes + "m ago"
        : minutes < 1440
          ? Math.floor(minutes / 60) + "h ago"
          : Math.floor(minutes / 1440) + "d ago";
  };
  const text = (html) =>
    new DOMParser().parseFromString(html, "text/html").body.textContent.trim();
  const cat = (id) =>
    categories.find((c) => c.id === id) || {
      name: "Community",
      color: "788395",
    };
  const thread = (id) => "#topic/" + id;
  function flash(msg) {
    notice = msg;
    clearTimeout(timer);
    timer = setTimeout(() => (notice = ""), 3000);
  }
  function fail(e) {
    error = e.message;
    if (e.loggedOut) {
      user = null;
      location.reload();
    }
  }
  function route() {
    stop?.();
    const version = ++epoch;
    const id = Number(location.hash.match(/^#topic\/(\d+)$/)?.[1]);
    live = false;
    ready = false;
    current = null;
    comment = "";
    replyStarted = undefined;
    replyTo = null;
    error = "";
    menu = false;
    window.scrollTo(0, 0);
    stop = forum.subscribe(
      async ({ data }) => {
        if (version !== epoch) return;
        const session = data.attributes;
        user = session.currentUser;
        localLoginEnabled = session.localLoginEnabled;
        loginRequired = session.loginRequired && !user;
        if (loginRequired) {
          items = [];
          categories = [];
          current = null;
          ready = true;
          live = false;
          return;
        }
        categories = [...session.categories].sort(
          (a, b) =>
            Number(!!icons[b.name]) - Number(!!icons[a.name]) ||
            b.topicCount - a.topicCount,
        );
        const result = await refresh(id, version);
        if (version === epoch) {
          live = true;
          ready = true;
          error = "";
        }
        return result;
      },
      async (e) => {
        if (version !== epoch) return;
        if (
          id
            ? e.channel === "/topic/" + id
            : ["/new", "/latest", "/delete", "/recover", "/destroy"].includes(
                e.channel,
              )
        )
          await refresh(id, version);
      },
      (e) => {
        if (version === epoch) {
          live = false;
          fail(e);
        }
      },
    );
  }
  async function refresh(id, version = epoch) {
    if (id) {
      const document = await forum.request(
        "api/discussions/" + id + "?include=posts",
      );
      if (version !== epoch) return;
      const posts = document.included
        .map(unpack)
        .sort((a, b) => a.postNumber - b.postNumber);
      if (posts[0]?.postNumber !== 1)
        throw new Error("The opening post is unavailable.");
      let view = {
        ...unpack(document.data),
        posts,
        next: document.data.relationships.posts.links.next,
        pages: 1,
      };
      while (view.next && view.pages < current?.pages) {
        view = await loadReplies(view);
        if (version !== epoch) return;
      }
      current = view;
      return { ["/topic/" + id]: document.meta.messageBusLastId };
    }
    // Replay loaded cursors so live events and votes preserve the expanded feed.
    const refreshed = new Map();
    let cursor,
      count = 0;
    do {
      const page = await fetchPage(cursor);
      if (version !== epoch) return;
      for (const card of page.data.map(unpack)) refreshed.set(card.id, card);
      cursor = page.links?.next;
      count++;
    } while (cursor && count < loadedPages);
    items = [...refreshed.values()];
    nextPage = cursor;
    loadedPages = count;
  }
  onMount(() => {
    route();
    return () => {
      stop?.();
      clearTimeout(timer);
    };
  });
  function feed(id = 0, bookmarks = false) {
    category = id;
    savedOnly = bookmarks;
    term = "";
    menu = false;
    limit = 6;
    modal = "";
    if (location.hash) location.hash = "";
    else window.scrollTo(0, 0);
  }
  $: visible = items
    .filter(
      (t) =>
        (!category || t.categoryId === category) &&
        (!savedOnly || saved.includes(t.id)) &&
        t.title.toLowerCase().includes(term.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "New"
        ? Date.parse(b.createdAt) - Date.parse(a.createdAt)
        : sort === "Top"
          ? b.likeCount - a.likeCount
          : score(b) - score(a),
    );
  function score(t) {
    return (
      (t.likeCount * 3 + t.postsCount + 1) /
      Math.pow(
        2 + Math.max(0, (Date.now() - Date.parse(t.bumpedAt)) / 3600000),
        0.65,
      )
    );
  }
  $: threads = current ? [threadCard(current)] : visible.slice(0, limit);
  function save(id) {
    saved = saved.includes(id) ? saved.filter((i) => i !== id) : [...saved, id];
    localStorage.setItem("relay-saved", JSON.stringify(saved));
  }
  async function run(action) {
    if (busy) return;
    busy = true;
    error = "";
    try {
      await action();
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  }
  $: postingCategories = categories.filter((c) => c.canCreateTopic);
  function open(name) {
    menu = false;
    error = "";
    modal = name;
    dest =
      postingCategories.find((c) => c.id === category)?.id ??
      postingCategories[0]?.id;
  }
  function close() {
    modal = "";
    password = "";
    challenge = undefined;
    code = "";
    error = "";
  }
  async function auth() {
    if (user) {
      await forum.request("api/sessions/current", "DELETE");
    } else {
      const attributes = { login, password };
      if (challenge)
        Object.assign(attributes, {
          secondFactorMethod: method,
          secondFactorToken: code,
        });
      try {
        await forum.request("api/sessions", "POST", {
          data: { type: "sessions", attributes },
        });
      } catch (e) {
        const meta = e.body?.errors?.[0]?.meta;
        if (!meta?.secondFactorRequired) throw e;
        code = "";
        if (challenge) throw e;
        challenge = meta;
        method = meta.totpEnabled ? 1 : 2;
        return;
      }
    }
    location.reload();
  }
  function submitPost(type, attributes, started) {
    const typingDurationMsecs =
      started === undefined ? 0 : Math.round(performance.now() - started);
    return forum.request("api/" + type, "POST", {
      data: { type, attributes: { ...attributes, typingDurationMsecs } },
    });
  }
  async function publish() {
    const result = await submitPost(
      "discussions",
      { title, raw: body, categoryId: dest },
      topicStarted,
    );
    topicStarted = undefined;
    close();
    title = body = "";
    if (result.meta?.action === "enqueued")
      return flash("Pending moderator approval");
    if (!result.data) return flash("Submission received");
    location.hash = thread(result.data.id);
  }
  async function reply() {
    const id = current.id;
    const result = await submitPost(
      "discussion-posts",
      {
        topicId: id,
        raw: comment,
        replyToPostNumber: replyTo?.postNumber,
      },
      replyStarted,
    );
    if (id !== current?.id) return;
    replyStarted = undefined;
    comment = "";
    replyTo = null;
    if (result.meta?.action === "enqueued")
      return flash("Pending moderator approval");
    if (!result.data) return flash("Submission received");
    await refresh(id);
  }
  async function like(postId, acted) {
    if (!user) return open("login");

    await forum.request(
      "api/discussion-posts/" + postId + "/like",
      acted ? "DELETE" : "POST",
    );
    await refresh(current?.id);
  }
  async function share(id) {
    await navigator.clipboard.writeText(
      new URL(thread(id), location.href).href,
    );
    flash("Link copied");
  }
</script>

<svelte:window
  on:hashchange={route}
  on:keydown={(e) => {
    if (e.key === "Escape") {
      close();
      menu = false;
    }
  }}
/>
<header>
  <div class="bar">
    <button class="mobile" aria-label="Menu" on:click={() => (menu = !menu)}
      ><Menu /></button
    >
    <button class="brand" on:click={() => feed()}
      ><span><Radio size={25} /></span>relay</button
    >
    <label class="search"
      ><Search size={19} /><input
        placeholder="Search the feed"
        aria-label="Search the feed"
        bind:value={term}
        on:input={() => {
          if (current) location.hash = "";
        }}
      /></label
    >
    <button
      class="create"
      disabled={user && !postingCategories.length}
      on:click={() => open(user ? "create" : "login")}
      ><Plus size={19} /><span>Create</span></button
    >
    <button class="primary" on:click={() => open("login")}
      >{user?.username || "Log in"}</button
    >
  </div>
</header>
<div class="layout">
  <nav class:menu>
    <button
      class:active={!category && !savedOnly && !current}
      on:click={() => feed()}><House />Home</button
    >
    <button class:active={savedOnly && !current} on:click={() => feed(0, true)}
      ><Bookmark />Saved</button
    >
    <hr />
    <h3>Communities</h3>
    {#each categories as c}
      <button class:active={category === c.id} on:click={() => feed(c.id)}>
        <span class="avatar" style:background={"#" + c.color}
          ><svelte:component this={icons[c.name] ?? Hash} size={17} /></span
        >
        <span>{c.name}</span></button
      >
    {/each}
    <hr />
    <button class="reveal" on:click={() => open("reveal")}
      ><Layers />Behind the feed</button
    >
  </nav>
  <main>
    {#if loginRequired}
      <h1>Log in to view discussions</h1>
      <button class="primary" on:click={() => open("login")}>Log in</button>
    {:else if current}<button
        class="back"
        on:click={() => feed(category, savedOnly)}
        ><ArrowLeft /> Back to feed</button
      >
    {:else}
      <div class="row heading">
        <h1>{savedOnly ? "Saved" : category ? cat(category).name : "Home"}</h1>
        <small><i class:live></i>{live ? "Live" : "Connecting"}</small>
      </div>
      <div class="sort">
        {#each [["Hot", Flame], ["New", Clock], ["Top", Trophy]] as [label, icon]}
          <button class:chosen={sort === label} on:click={() => (sort = label)}
            ><svelte:component this={icon} size={16} />{label}</button
          >
        {/each}
      </div>
    {/if}
    {#if error && !modal}<p class="error">{error}</p>{/if}
    {#if !ready && !error}<p>Loading discussions…</p>
    {:else if ready && !loginRequired}
      {#each threads as topic (topic.id)}
        {@const c = cat(topic.categoryId)}

        {@const illustrated =
          c.name === "Outdoors" && /cloud|mountain|sunrise/i.test(topic.title)}
        <article>
          <div class="meta">
            <button on:click={() => feed(c.id)}
              ><span class="avatar" style:background={"#" + c.color}
                ><svelte:component
                  this={icons[c.name] ?? Hash}
                  size={17}
                /></span
              >{c.name}</button
            ><span>·</span>u/{topic.username} <span>·</span>
            {age(topic.createdAt)}
          </div>
          <a class="story" href={thread(topic.id)}>
            <h2>{topic.title}</h2>
            {#if illustrated}<Range />{/if}
            {#if current || !illustrated}<p class:excerpt={!current}>
                {topic.excerpt}
              </p>{/if}
          </a>
          <div class="actions">
            <button
              class:liked={topic.opLiked}
              disabled={busy || user?.id === topic.authorId}
              title="Like"
              aria-label="Like"
              on:click={() => run(() => like(topic.firstPostId, topic.opLiked))}
              ><ArrowBigUp size={21} />{topic.opLikeCount || 0}</button
            >
            <a href={thread(topic.id)}
              ><MessageCircle size={17} />{Math.max(0, topic.postsCount - 1)}
              <span>comments</span></a
            >
            <button
              aria-label="Share"
              on:click={() => run(() => share(topic.id))}
              ><Share size={17} /><span>Share</span></button
            >
            <button
              class="save"
              class:liked={saved.includes(topic.id)}
              aria-label="Save"
              aria-pressed={saved.includes(topic.id)}
              on:click={() => save(topic.id)}
              ><Bookmark
                size={18}
                fill={saved.includes(topic.id) ? "currentColor" : "none"}
              /></button
            >
          </div>
        </article>
        {#if current}
          <section>
            {#if user && current.canReply}
              <form on:submit|preventDefault={() => run(reply)}>
                {#if replyTo}<button
                    type="button"
                    on:click={() => (replyTo = null)}
                    >Replying to {replyTo.username} <X size={15} /></button
                  >{/if}
                <textarea
                  id="comment"
                  placeholder="Join the conversation"
                  bind:value={comment}
                  on:input={() => (replyStarted ??= performance.now())}
                  required
                ></textarea>
                <button class="primary" disabled={busy}>Comment</button>
              </form>
            {:else if !user}<button
                class="primary"
                on:click={() => open("login")}>Log in to comment</button
              >{/if}
            {#each current.posts.slice(1) as post}
              <div class="comment" class:child={post.replyToPostNumber > 1}>
                <b>u/{post.username}</b> · {age(post.createdAt)}
                <p>{text(post.cooked)}</p>
                <div class="row">
                  <button
                    class:liked={post.liked}
                    disabled={user?.id === post.userId}
                    on:click={() => run(() => like(post.id, post.liked))}
                    ><ArrowBigUp size={18} />{post.likeCount || 0}</button
                  >
                  {#if current.canReply}<button
                      on:click={() => {
                        replyTo = post;
                        document.querySelector("#comment")?.focus();
                      }}>Reply</button
                    >{/if}
                </div>
              </div>
            {/each}
            {#if current.next}<button
                disabled={busy}
                on:click={() => run(moreReplies)}>More comments</button
              >{/if}
          </section>
        {/if}
      {:else}<section>
          {savedOnly
            ? "Save a post to find it here."
            : "No matching discussions in the latest feed."}
        </section>{/each}
      {#if !current && (visible.length > limit || nextPage)}<button
          disabled={busy}
          on:click={() => run(more)}>Show more</button
        >{/if}
    {/if}
  </main>
  <aside>
    <section>
      <h3>Popular communities</h3>
      {#each categories.slice(0, 5) as c, i}
        <button on:click={() => feed(c.id)}
          ><em>{i + 1}</em><span class="avatar" style:background={"#" + c.color}
            ><svelte:component this={icons[c.name] ?? Hash} size={17} /></span
          >
          <div>
            {c.name}<small
              >{c.topicCount} {c.topicCount === 1 ? "topic" : "topics"}</small
            >
          </div>
          <ChevronRight size={16} /></button
        >
      {/each}
    </section>
  </aside>
</div>
{#if modal}
  <div class="shade">
    <dialog open aria-label={modal}>
      <button class="close" aria-label="Close" on:click={close}><X /></button>
      {#if modal === "reveal"}
        <h3>Behind the feed</h3>
        <h1>It’s Discourse.</h1>
        <p>
          Relay renders this feed in SvelteKit. The accounts, permissions, posts
          and live updates all come from the same Discourse forum.
        </p>
        <a
          class="primary"
          target="_blank"
          rel="noreferrer"
          href={original + (current ? "/t/" + current.id : "/latest")}
          >Open {current ? "this thread" : "the forum"} in Ember <ChevronRight
            size={17}
          /></a
        >
      {:else if modal === "login"}
        <h2>{user ? "Signed in as " + user.username : "Log in to Relay"}</h2>
        {#if !user && (!localLoginEnabled || (challenge && !challenge.totpEnabled && !challenge.backupEnabled))}
          <a class="primary" href={original + "/login"}
            >Log in through Discourse</a
          >
        {:else}
          <form on:submit|preventDefault={() => run(auth)}>
            {#if challenge}
              <select aria-label="Verification method" bind:value={method}>
                {#if challenge.totpEnabled}<option value={1}
                    >Authenticator code</option
                  >{/if}
                {#if challenge.backupEnabled}<option value={2}
                    >Backup code</option
                  >{/if}
              </select>
              <input
                required
                placeholder="Verification code"
                autocomplete="one-time-code"
                bind:value={code}
              />
            {:else if !user}
              <input
                required
                placeholder="Username or email"
                autocomplete="username"
                bind:value={login}
              />
              <input
                required
                placeholder="Password"
                type="password"
                autocomplete="current-password"
                bind:value={password}
              />
            {/if}
            <button class="primary" disabled={busy}
              >{user ? "Log out" : "Log in"}</button
            >
          </form>
        {/if}
      {:else}
        <h2>Create a post</h2>
        <form on:submit|preventDefault={() => run(publish)}>
          <select bind:value={dest}
            >{#each postingCategories as c}<option value={c.id}>{c.name}</option
              >{/each}</select
          >
          <input required placeholder="Title" bind:value={title} /><textarea
            required
            placeholder="What’s on your mind?"
            bind:value={body}
            on:input={() => (topicStarted ??= performance.now())}
          ></textarea>
          <button class="primary" disabled={busy}>Post</button>
        </form>
      {/if}
      {#if error}<p class="error">{error}</p>{/if}
    </dialog>
  </div>
{/if}
{#if notice}<div class="notice"><Check size={17} />{notice}</div>{/if}
