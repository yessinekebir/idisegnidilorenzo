const search = document.getElementById("search");
const gallery = document.getElementById("gallery");
const count = document.getElementById("count");
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImg");

let cards = [];

function updateCount() {
    const visibleCards = cards.filter(
        card => !card.classList.contains("hidden")
    );

    count.textContent =
        visibleCards.length +
        (visibleCards.length === 1
            ? " disegno mostrato"
            : " disegni mostrati");
}

function filterDrawings() {
    const query = search.value.toLocaleLowerCase("it").trim();

    cards.forEach(card => {
        card.classList.toggle("hidden", !card.dataset.name.includes(query));
    });

    updateCount();
}

function openLightbox(src, alt) {
    lightboxImage.src = src;
    lightboxImage.alt = alt;
    lightbox.classList.add("show");
}

function closeLightbox() {
    lightbox.classList.remove("show");
}

function createCard(file) {
    const title = file.name.replace(/\.(?:jpe?g|png)$/i, "");
    const card = document.createElement("article");
    const image = document.createElement("img");
    const caption = document.createElement("div");

    card.className = "card";
    card.dataset.name = title.toLocaleLowerCase("it");

    image.src =
        file.download_url ||
        `https://raw.githubusercontent.com/yessinekebir/idisegnidilorenzo/master/${file.path
            .split("/")
            .map(encodeURIComponent)
            .join("/")}`;
    image.alt = title;
    image.loading = "lazy";
    image.addEventListener("click", () => openLightbox(image.src, image.alt));

    caption.className = "caption";
    caption.textContent = title;

    card.append(image, caption);
    return card;
}

async function readDrawings() {
    const drawings = [];
    let page = 1;
    let pageEntries;

    do {
        const params = new URLSearchParams({
            ref: "master",
            per_page: "100",
            page: String(page),
        });
        const response = await fetch(
            `https://api.github.com/repos/yessinekebir/idisegnidilorenzo/contents/disegni?${params}`
        );

        if (!response.ok) {
            throw new Error(`GitHub API returned ${response.status}`);
        }

        pageEntries = await response.json();
        if (!Array.isArray(pageEntries)) {
            throw new Error("GitHub API returned an unexpected response");
        }

        drawings.push(
            ...pageEntries.filter(
                file =>
                    file.type === "file" &&
                    /\.(?:jpe?g|png)$/i.test(file.name)
            )
        );
        page += 1;
    } while (pageEntries.length === 100);

    return drawings.sort((a, b) =>
        a.name.localeCompare(b.name, "it", { sensitivity: "base" })
    );
}

search.addEventListener("input", filterDrawings);
lightbox.addEventListener("click", closeLightbox);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeLightbox();
    }
});

count.textContent = "Caricamento disegni...";

readDrawings()
    .then(drawings => {
        gallery.replaceChildren(...drawings.map(createCard));
        cards = Array.from(gallery.querySelectorAll(".card"));
        filterDrawings();
    })
    .catch(error => {
        console.error("Impossibile caricare i disegni:", error);
        count.textContent = "Impossibile caricare i disegni.";
    });
