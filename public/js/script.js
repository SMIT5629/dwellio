(() => {
    "use strict";

    // Bootstrap client-side form validation
    const forms = document.querySelectorAll(".needs-validation");
    Array.from(forms).forEach((form) => {
        form.addEventListener("submit", (event) => {
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add("was-validated");
        }, false);
    });

    // Helper: lightweight toast notification
    function showToast(message, type = "dark") {
        let container = document.getElementById("dwellioToastContainer");
        if (!container) {
            container = document.createElement("div");
            container.id = "dwellioToastContainer";
            container.className = "dwellio-toast-container";
            document.body.appendChild(container);
        }

        const toast = document.createElement("div");
        toast.className = `toast align-items-center text-bg-${type} border-0 show mb-2`;
        toast.setAttribute("role", "status");
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button>
            </div>
        `;
        toast.querySelector(".btn-close").addEventListener("click", () => toast.remove());
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 2800);
    }

    // Wishlist AJAX toggle
    document.addEventListener("click", async (event) => {
        const btn = event.target.closest(".wishlist-btn");
        if (!btn) return;

        event.preventDefault();
        event.stopPropagation();

        const listingId = btn.dataset.listingId;
        if (!listingId) return;

        btn.disabled = true;
        try {
            const res = await fetch(`/wishlist/${listingId}`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                },
            });

            if (res.status === 401) {
                window.location.href = "/login";
                return;
            }

            const data = await res.json();
            if (!res.ok || !data.success) {
                showToast(data.message || "Could not update wishlist.", "danger");
                return;
            }

            const icon = btn.querySelector("i");
            if (data.saved) {
                btn.classList.add("saved", "pulse");
                btn.setAttribute("aria-label", "Remove from wishlist");
                btn.setAttribute("title", "Remove from wishlist");
                if (icon) {
                    icon.classList.remove("fa-regular");
                    icon.classList.add("fa-solid");
                }
                showToast("Saved to your wishlist", "dark");
            } else {
                btn.classList.remove("saved");
                btn.setAttribute("aria-label", "Save to wishlist");
                btn.setAttribute("title", "Save to wishlist");
                if (icon) {
                    icon.classList.remove("fa-solid");
                    icon.classList.add("fa-regular");
                }
                showToast("Removed from your wishlist", "secondary");

                // If on dedicated wishlist page, remove card smoothly
                const cardCol = btn.closest("[data-wishlist-card]");
                if (cardCol) {
                    cardCol.style.transition = "opacity 0.25s ease, transform 0.25s ease";
                    cardCol.style.opacity = "0";
                    cardCol.style.transform = "scale(0.95)";
                    setTimeout(() => {
                        cardCol.remove();
                        const grid = document.getElementById("wishlistGrid");
                        if (grid && grid.querySelectorAll("[data-wishlist-card]").length === 0) {
                            const emptyState = document.getElementById("wishlistEmpty");
                            if (emptyState) emptyState.classList.remove("d-none");
                            grid.classList.add("d-none");
                        }
                    }, 250);
                }
            }

            // Update navbar wishlist badge counts
            document.querySelectorAll(".wishlist-count-badge").forEach((badge) => {
                badge.textContent = data.count;
                badge.classList.toggle("d-none", data.count === 0);
            });

            // Update wishlist page heading count if present
            const pageCount = document.getElementById("wishlistPageCount");
            if (pageCount) {
                pageCount.textContent = `${data.count} saved ${data.count === 1 ? "stay" : "stays"}`;
            }

            setTimeout(() => btn.classList.remove("pulse"), 320);
        } catch (err) {
            showToast("Network error. Please try again.", "danger");
        } finally {
            btn.disabled = false;
        }
    });

    // Password visibility toggle on auth forms
    document.querySelectorAll(".toggle-password-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetId = btn.dataset.target;
            const input = document.getElementById(targetId);
            if (!input) return;

            const icon = btn.querySelector("i");
            const isHidden = input.type === "password";
            input.type = isHidden ? "text" : "password";
            if (icon) {
                icon.classList.toggle("fa-eye", !isHidden);
                icon.classList.toggle("fa-eye-slash", isHidden);
            }
        });
    });

    // Live avatar preview on signup form
    const avatarInput = document.getElementById("avatar");
    const avatarPreview = document.getElementById("avatarPreview");
    if (avatarInput && avatarPreview) {
        avatarInput.addEventListener("change", () => {
            const file = avatarInput.files && avatarInput.files[0];
            if (!file || !file.type.startsWith("image/")) {
                avatarPreview.classList.add("d-none");
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                avatarPreview.src = e.target.result;
                avatarPreview.classList.remove("d-none");
            };
            reader.readAsDataURL(file);
        });
    }
})();
