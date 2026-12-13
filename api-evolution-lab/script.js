"use strict";

(() => {
  const users = {
    v1: [{ id: 101, name: "Karthik", email: "user@example.com" }],
    v2: [{ id: 101, fullName: "Karthik", email: "user@example.com", phone: "9876543210" }],
    v3: [{ userId: 101, profile: { fullName: "Karthik", emailAddress: "user@example.com" }, status: "active" }]
  };
  const versionNames = { v1: "Version 1", v2: "Version 2", v3: "Version 3" };
  const $ = (id) => document.getElementById(id);
  const methodSelect = $("method-select");
  const versionSelect = $("version-select");
  const endpointInput = $("endpoint-input");
  const requestJson = $("request-json");
  const responseOutput = $("response-output");
  const responseStatus = $("response-status");
  const responseTime = $("response-time");
  const responseLabel = $("response-label");
  const responseFoot = $("response-foot");
  const copyButton = $("copy-response");
  let lastResponse = null;
  let hasResponse = false;
  let toastTimer;

  function pretty(value) {
    return JSON.stringify(value, null, 2);
  }

  function setEndpointVersion(version) {
    versionSelect.value = version;
    const currentRoute = endpointInput.value.trim().match(/^\/api\/v[1-3]\/users(?:\/(\d+))?\/?$/);
    const itemId = currentRoute && currentRoute[1] ? currentRoute[1] : "101";
    const itemRoute = ["PUT", "DELETE"].includes(methodSelect.value)
      || (methodSelect.value === "GET" && currentRoute && currentRoute[1]);
    endpointInput.value = `/api/${version}/users${itemRoute ? `/${itemId}` : ""}`;
    updateEndpointHint();
  }

  function updateEndpointHint() {
    const method = methodSelect.value;
    const endpoint = endpointInput.value.trim();
    $("endpoint-help").innerHTML = `Request route: <code>${escapeHtml(method)} ${escapeHtml(endpoint || "/api/v1/users")}</code>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function showResponse(status, payload, elapsed, label) {
    lastResponse = payload;
    hasResponse = true;
    responseOutput.textContent = pretty(payload);
    responseStatus.textContent = String(status);
    responseStatus.className = "response-status " + (status >= 400 ? "error" : status === 201 ? "created" : "success");
    responseTime.textContent = `${elapsed} ms`;
    responseLabel.textContent = label;
    responseFoot.className = "response-foot " + (status >= 400 ? "error" : "success");
    responseFoot.innerHTML = `<span class="response-dot"></span> ${status >= 400 ? "Request returned an error" : "Response received · simulated locally"}`;
    copyButton.disabled = false;
  }

  function makeError(status, error, message) {
    return { error, message, status };
  }

  function validUserBody(body, version) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return "Request body must be a JSON object.";
    }
    if (version === "v1") {
      if (typeof body.name !== "string" || !body.name.trim()) return 'Missing required field "name" (string).';
      if (typeof body.email !== "string" || !body.email.trim()) return 'Missing required field "email" (string).';
    } else if (version === "v2") {
      if (typeof body.fullName !== "string" || !body.fullName.trim()) return 'Missing required field "fullName" (string).';
      if (typeof body.email !== "string" || !body.email.trim()) return 'Missing required field "email" (string).';
    } else {
      if (!body.profile || typeof body.profile !== "object" || Array.isArray(body.profile)) {
        return 'Missing required field "profile" (object).';
      }
      if (typeof body.profile.fullName !== "string" || !body.profile.fullName.trim()) return 'Missing required field "profile.fullName" (string).';
      if (typeof body.profile.emailAddress !== "string" || !body.profile.emailAddress.trim()) return 'Missing required field "profile.emailAddress" (string).';
    }
    return null;
  }

  function simulateRequest() {
    const started = performance.now();
    const method = methodSelect.value.trim().toUpperCase();
    const endpoint = endpointInput.value.trim();
    const match = endpoint.match(/^\/api\/(v[1-3])\/users(?:\/(\d+))?\/?$/);
    const finish = (status, payload, label) => {
      const elapsed = Math.max(12, Math.round(performance.now() - started + 32 + Math.random() * 45));
      showResponse(status, payload, elapsed, label);
    };

    if (!["GET", "POST", "PUT", "DELETE"].includes(method)) {
      finish(405, makeError(405, "Method Not Allowed", `The ${method || "(empty)"} method is not supported. Use GET, POST, PUT, or DELETE.`), "Method not allowed");
      return;
    }
    if (!match) {
      finish(404, makeError(404, "Not Found", `No simulated route matches "${endpoint || "(empty endpoint)"}". Use /api/vN/users or /api/vN/users/{id}.`), "Route not found");
      return;
    }

    const version = match[1];
    const routeId = match[2] ? Number(match[2]) : null;
    const isItemRoute = routeId !== null;
    const userId = (user) => user.id === undefined ? user.userId : user.id;
    const userIndex = isItemRoute ? users[version].findIndex((user) => userId(user) === routeId) : -1;

    if (method === "GET") {
      if (isItemRoute) {
        if (userIndex === -1) {
          finish(404, makeError(404, "User Not Found", `No ${version.toUpperCase()} user with ID ${routeId} exists.`), "User not found");
          return;
        }
        const user = users[version][userIndex];
        finish(200, { data: { ...user, ...(user.profile ? { profile: { ...user.profile } } : {}) }, version }, `${method} ${endpoint}`);
        return;
      }
      finish(200, { data: users[version].map((user) => ({ ...user, ...(user.profile ? { profile: { ...user.profile } } : {}) })), version, count: users[version].length }, `${method} ${endpoint}`);
      return;
    }

    if (method === "POST" && isItemRoute) {
      finish(405, makeError(405, "Method Not Allowed", "POST creates users at the collection route /api/vN/users."), "Method not allowed");
      return;
    }
    if (["PUT", "DELETE"].includes(method) && !isItemRoute) {
      finish(404, makeError(404, "User ID Required", `${method} requires an individual user route such as /api/${version}/users/101.`), "User ID required");
      return;
    }
    if (["PUT", "DELETE"].includes(method) && userIndex === -1) {
      finish(404, makeError(404, "User Not Found", `No ${version.toUpperCase()} user with ID ${routeId} exists.`), "User not found");
      return;
    }
    if (method === "DELETE") {
      users[version].splice(userIndex, 1);
      finish(204, null, `${method} ${endpoint}`);
      responseFoot.innerHTML = '<span class="response-dot"></span> User deleted · 204 No Content';
      return;
    }

    let body;
    try {
      body = JSON.parse(requestJson.value);
    } catch (error) {
      finish(400, makeError(400, "Invalid JSON", `Request body is not valid JSON: ${error.message}`), "Invalid JSON");
      return;
    }
    const validationMessage = validUserBody(body, version);
    if (validationMessage) {
      finish(422, makeError(422, "Validation Error", validationMessage), "Validation failed");
      return;
    }
    if (method === "PUT") {
      const current = users[version][userIndex];
      const updated = version === "v1"
        ? { id: routeId, name: body.name.trim(), email: body.email.trim() }
        : version === "v2"
          ? { id: routeId, fullName: body.fullName.trim(), email: body.email.trim(), phone: body.phone || "" }
          : { userId: routeId, profile: { fullName: body.profile.fullName.trim(), emailAddress: body.profile.emailAddress.trim() }, status: current.status || "active" };
      users[version][userIndex] = updated;
      finish(200, { data: updated, version, message: `User ${routeId} updated successfully.` }, `${method} ${endpoint}`);
      return;
    }

    const nextId = Math.max(...users[version].map((user) => user.id || user.userId || 0)) + 1;
    const created = version === "v1"
      ? { id: nextId, name: body.name.trim(), email: body.email.trim() }
      : version === "v2"
        ? { id: nextId, fullName: body.fullName.trim(), email: body.email.trim(), phone: body.phone || "" }
        : { userId: nextId, profile: { fullName: body.profile.fullName.trim(), emailAddress: body.profile.emailAddress.trim() }, status: "active" };
    users[version].push(created);
    finish(201, { data: created, version, message: "User created successfully." }, `${method} ${endpoint}`);
  }

  function updateRequestBody() {
    const version = versionSelect.value;
    const method = methodSelect.value;
    const versionedBody = version === "v1"
      ? { name: "Karthik", email: "user@example.com" }
      : version === "v2"
        ? { fullName: "Karthik", email: "user@example.com", phone: "9876543210" }
        : { profile: { fullName: "Karthik", emailAddress: "user@example.com" } };
    if (["POST", "PUT"].includes(method)) requestJson.value = pretty(versionedBody);
    if (method === "DELETE") endpointInput.value = `/api/${version}/users/101`;
    updateEndpointHint();
  }

  function sampleFor(version) {
    return users[version][0] || (version === "v1"
      ? { id: 101, name: "Karthik", email: "user@example.com" }
      : version === "v2"
        ? { id: 101, fullName: "Karthik", email: "user@example.com", phone: "9876543210" }
        : { userId: 101, profile: { fullName: "Karthik", emailAddress: "user@example.com" }, status: "active" });
  }

  function updateSamplePreview() {
    const version = $("sample-version").value;
    $("sample-title").textContent = `${versionNames[version]} response`;
    $("sample-json").textContent = pretty(sampleFor(version));
  }

  function clientCompatibility(client, version) {
    const sample = sampleFor(version);
    if (client === "old") {
      const compatible = typeof sample.name === "string";
      return {
        compatible,
        expected: "name: string",
        provided: sample.name === undefined ? "name: missing" : `name: ${typeof sample.name}`,
        message: compatible
          ? "Compatible. The response includes a top-level name string, so the old client can read it."
          : `Incompatible. ${version.toUpperCase()} does not provide the top-level name string required by the old client.`
      };
    }
    const compatible = version === "v1" ? typeof sample.name === "string"
      : version === "v2" ? typeof sample.fullName === "string"
        : typeof sample.profile?.fullName === "string" && typeof sample.profile?.emailAddress === "string";
    return {
      compatible,
      expected: version === "v1" ? "name: string" : version === "v2" ? "fullName: string" : "profile.fullName + emailAddress",
      provided: version === "v1" ? (sample.name === undefined ? "name: missing" : "name: string")
        : version === "v2" ? (sample.fullName === undefined ? "fullName: missing" : "fullName: string")
          : (sample.profile ? "profile.fullName + emailAddress" : "profile: missing"),
      message: compatible
        ? `Compatible. The updated client understands the ${version.toUpperCase()} response contract.`
        : `Incompatible. The updated client contract does not match the ${version.toUpperCase()} response shape.`
    };
  }

  function renderCompatibility() {
    const result = clientCompatibility($("client-select").value, $("compat-version-select").value);
    $("compat-mark").textContent = result.compatible ? "✓" : "×";
    $("compat-mark").className = `result-mark ${result.compatible ? "success" : "failure"}`;
    $("compat-result-title").textContent = result.compatible ? "Client compatible" : "Breaking change detected";
    $("compat-result-copy").textContent = result.message;
    $("contract-expected").textContent = result.expected;
    $("contract-provided").textContent = result.provided;
  }

  const originalBreakingResponse = { id: 101, name: "Karthik", email: "user@example.com" };
  const breakingDescriptions = {
    rename: "Renaming name to fullName removes the property the old client reads. The client cannot find the value it depends on.",
    remove: "Removing name means the old client receives no value for a required property, so code that reads it can fail.",
    type: "Changing name from a string to a number violates the old client’s expected type and can break string operations.",
    structure: "Moving name inside profile changes its path. The old client looks for a top-level name and cannot find it."
  };

  function modifiedResponse(change) {
    if (change === "rename") return { id: 101, fullName: "Karthik", email: "user@example.com" };
    if (change === "remove") return { id: 101, email: "user@example.com" };
    if (change === "type") return { id: 101, name: 101, email: "user@example.com" };
    return { id: 101, profile: { name: "Karthik" }, email: "user@example.com" };
  }

  function updateBreakingExplanation() {
    $("breaking-explanation").querySelector("p").innerHTML = escapeHtml(breakingDescriptions[$("breaking-select").value])
      .replace(/name/g, "<code>name</code>")
      .replace(/fullName/g, "<code>fullName</code>")
      .replace(/profile/g, "<code>profile</code>");
  }

  function simulateBreakingChange() {
    const change = $("breaking-select").value;
    const modified = modifiedResponse(change);
    $("original-response").textContent = pretty(originalBreakingResponse);
    $("modified-response").textContent = pretty(modified);
    $("breaking-mark").textContent = "×";
    $("breaking-mark").className = "result-mark failure";
    $("breaking-result-title").textContent = "Old client fails";
    $("breaking-result-copy").textContent = breakingDescriptions[change];
  }

  function showToast(message) {
    let toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), 2200);
  }

  methodSelect.addEventListener("change", () => {
    const method = methodSelect.value;
    const showBody = ["POST", "PUT"].includes(method);
    $("request-body-wrap").classList.toggle("is-hidden", !showBody);
    const routeMatch = endpointInput.value.trim().match(/^\/api\/(v[1-3])\/users(?:\/(\d+))?\/?$/);
    if (routeMatch) {
      const itemRoute = ["PUT", "DELETE"].includes(method) || (method === "GET" && routeMatch[2]);
      const itemId = routeMatch[2] || "101";
      endpointInput.value = `/api/${routeMatch[1]}/users${itemRoute ? `/${itemId}` : ""}`;
    }
    $("request-body-help").textContent = method === "PUT"
      ? "PUT replaces the selected user's fields. Use an existing user ID in the endpoint and the selected version's complete user shape."
      : "POST V1 accepts name and email. V2 and V3 use their versioned schemas.";
    if (["POST", "PUT"].includes(method)) updateRequestBody();
    else if (method === "DELETE") updateEndpointHint();
    updateEndpointHint();
  });
  versionSelect.addEventListener("change", () => {
    setEndpointVersion(versionSelect.value);
    updateRequestBody();
  });
  endpointInput.addEventListener("input", updateEndpointHint);
  endpointInput.addEventListener("change", () => {
    const match = endpointInput.value.trim().match(/^\/api\/(v[1-3])\/users(?:\/\d+)?\/?$/);
    if (match) versionSelect.value = match[1];
    updateEndpointHint();
  });
  $("send-request").addEventListener("click", simulateRequest);
  $("request-json").addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") simulateRequest();
  });
  $("fill-example").addEventListener("click", updateRequestBody);
  $("reset-request").addEventListener("click", () => {
    methodSelect.value = "GET";
    $("request-body-wrap").classList.add("is-hidden");
    $("request-body-help").textContent = "POST V1 accepts name and email. V2 and V3 use their versioned schemas.";
    setEndpointVersion("v1");
    updateRequestBody();
    responseOutput.textContent = pretty({ message: "Configure a request and press Send Request.", hint: "Try GET /api/v1/users" });
    responseStatus.textContent = "—";
    responseStatus.className = "response-status neutral";
    responseTime.textContent = "—";
    responseLabel.textContent = "Awaiting request";
    responseFoot.className = "response-foot";
    responseFoot.innerHTML = '<span class="response-dot"></span> Ready to simulate';
    copyButton.disabled = true;
    lastResponse = null;
    hasResponse = false;
    updateEndpointHint();
  });
  copyButton.addEventListener("click", async () => {
    if (!hasResponse) return;
    try {
      await navigator.clipboard.writeText(pretty(lastResponse));
      showToast("Response JSON copied to clipboard.");
    } catch (error) {
      const helper = document.createElement("textarea");
      helper.value = pretty(lastResponse);
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      if (copied) showToast("Response JSON copied to clipboard.");
      else showToast("Clipboard unavailable. Select and copy the response JSON.");
    }
  });
  $("sample-version").addEventListener("change", updateSamplePreview);
  $("run-compatibility").addEventListener("click", renderCompatibility);
  $("run-scenarios").addEventListener("click", () => {
    document.querySelectorAll(".scenario-card").forEach((card) => card.classList.add("scenario-highlight"));
    showToast("All three compatibility scenarios are shown above.");
    setTimeout(() => document.querySelectorAll(".scenario-card").forEach((card) => card.classList.remove("scenario-highlight")), 1300);
  });
  $("breaking-select").addEventListener("change", updateBreakingExplanation);
  $("simulate-breaking").addEventListener("click", simulateBreakingChange);

  const menuToggle = $("menu-toggle");
  menuToggle.addEventListener("click", () => {
    const open = $("sidebar").classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll(".nav-link, .brand, .hero-actions a, .quick-link, .text-link, .page-footer a").forEach((link) => {
    link.addEventListener("click", () => {
      $("sidebar").classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
  const pageSections = [...document.querySelectorAll(".page-section")];
  const navLinks = [...document.querySelectorAll(".nav-link")];
  const pageNames = { dashboard: "Dashboard", simulator: "API Simulator", comparison: "Version Comparison", compatibility: "Compatibility Lab", documentation: "Documentation" };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const id = visible.target.id;
      $("current-page").textContent = pageNames[id] || "Dashboard";
      navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));
    }, { rootMargin: "-18% 0px -65% 0px", threshold: [0, .1, .3] });
    pageSections.forEach((section) => observer.observe(section));
  }

  $("request-body-wrap").classList.add("is-hidden");
  updateEndpointHint();
  updateRequestBody();
  updateSamplePreview();
  updateBreakingExplanation();
  $("original-response").textContent = pretty(originalBreakingResponse);
  $("modified-response").textContent = pretty(originalBreakingResponse);
})();
