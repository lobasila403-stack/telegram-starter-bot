
import { InlineKeyboard } from "grammy";
import { readFile, writeFile } from "node:fs/promises";

const ADMIN_ID = process.env.ADMIN_ID;
const PAYMENT_DETAILS =
  process.env.PAYMENT_DETAILS || "Реквизиты сообщит администратор";

const DB_FILE = "./orders.json";

const STARS = {
  50: 40,
  100: 80,
  250: 200,
  500: 400,
  1000: 800
};

let orders = {};
let nextOrder = 1001;
const awaitingReceipt = {};

async function saveOrders() {
  await writeFile(
    DB_FILE,
    JSON.stringify({ orders, nextOrder }, null, 2)
  );
}

async function loadOrders() {
  try {
    const data = JSON.parse(await readFile(DB_FILE, "utf8"));
    orders = data.orders || {};
    nextOrder = data.nextOrder || 1001;
  } catch {
    orders = {};
    nextOrder = 1001;
    await saveOrders();
  }
}

function isAdmin(ctx) {
  return ADMIN_ID &&
    String(ctx.from?.id) === String(ADMIN_ID);
}

function mainMenu() {
  return new InlineKeyboard()
    .text("⭐ Купить Stars", "stars").row()
    .text("💎 Premium", "premium").row()
    .text("💠 GRAM", "gram").row()
    .text("🧮 Калькулятор", "calc").row()
    .text("👤 Профиль", "profile").row()
    .text("📦 Мои заказы", "orders").row()
    .text("💬 Поддержка", "support");
}

function backButton() {
  return new InlineKeyboard().text("⬅️ Главное меню", "home");
}

function getMyOrders(userId) {
  return Object.values(orders).filter(
    order => order.userId === userId
  );
}

function orderText(order) {
  return (
    `📦 Заказ #${order.id}\n` +
    `Товар: ${order.product}\n` +
    `Сумма: ${order.price}\n` +
    `Статус: ${order.status}`
  );
}

export async function registerCommands(bot) {
  await loadOrders();

  bot.command("start", async (ctx) => {
    await ctx.reply(
      `🌌 NEBULA SHOP

Добро пожаловать, ${ctx.from.first_name}!

⭐ Telegram Stars
💎 Telegram Premium
💠 GRAM

Выбери нужный раздел:`,
      { reply_markup: mainMenu() }
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      "🌌 NEBULA SHOP\n\n/start — главное меню\n/orders — мои заказы\n/admin — админ-панель"
    );
  });

  bot.command("orders", async (ctx) => {
    const mine = getMyOrders(ctx.from.id);

    if (!mine.length) {
      return ctx.reply("📦 У тебя пока нет заказов.");
    }

    await ctx.reply(
      "📦 ТВОИ ЗАКАЗЫ\n\n" +
      mine.map(orderText).join("\n\n")
    );
  });

  bot.command("admin", async (ctx) => {
    if (!isAdmin(ctx)) {
      return ctx.reply("⛔ Нет доступа.");
    }

    const all = Object.values(orders);

    await ctx.reply(
      `👑 NEBULA ADMIN

Всего заказов: ${all.length}
Ожидают проверки: ${
  all.filter(o => o.status === "Чек отправлен").length
}`
    );
  });

  bot.callbackQuery("home", async (ctx) => {
    await ctx.answerCallbackQuery();

    await ctx.editMessageText(
      "🌌 NEBULA SHOP\n\nГлавное меню:",
      { reply_markup: mainMenu() }
    );
  });

  bot.callbackQuery("stars", async (ctx) => {
    await ctx.answerCallbackQuery();

    await ctx.editMessageText(
      `⭐ TELEGRAM STARS

50 ⭐ — 40 грн
100 ⭐ — 80 грн
250 ⭐ — 200 грн
500 ⭐ — 400 грн
1000 ⭐ — 800 грн

Выбери количество:`,
      {
        reply_markup: new InlineKeyboard()
          .text("50 ⭐", "buy_50")
          .text("100 ⭐", "buy_100").row()
          .text("250 ⭐", "buy_250")
          .text("500 ⭐", "buy_500").row()
          .text("1000 ⭐", "buy_1000").row()
          .text("⬅️ Назад", "home")
      }
    );
  });

  bot.callbackQuery("premium", async (ctx) => {
    await ctx.answerCallbackQuery();

    await ctx.editMessageText(
      "💎 TELEGRAM PREMIUM\n\nКаталог скоро появится.",
      { reply_markup: backButton() }
    );
  });

  bot.callbackQuery("gram", async (ctx) => {
    await ctx.answerCallbackQuery();

    await ctx.editMessageText(
      "💠 GRAM\n\nКаталог скоро появится.",
      { reply_markup: backButton() }
    );
  });

  bot.callbackQuery("calc", async (ctx) => {
    await ctx.answerCallbackQuery();

    await ctx.editMessageText(
      `🧮 КАЛЬКУЛЯТОР

50 ⭐ = 40 грн
100 ⭐ = 80 грн
250 ⭐ = 200 грн
500 ⭐ = 400 грн
1000 ⭐ = 800 грн`,
      { reply_markup: backButton() }
    );
  });

  bot.callbackQuery("profile", async (ctx) => {
    await ctx.answerCallbackQuery();

    const mine = getMyOrders(ctx.from.id);

    await ctx.editMessageText(
      `👤 МОЙ ПРОФИЛЬ

Имя: ${ctx.from.first_name}
ID: ${ctx.from.id}
Заказов: ${mine.length}

🌌 NEBULA SHOP`,
      { reply_markup: backButton() }
    );
  });

  bot.callbackQuery("orders", async (ctx) => {
    await ctx.answerCallbackQuery();

    const mine = getMyOrders(ctx.from.id);

    const text = mine.length
      ? mine.map(orderText).join("\n\n")
      : "У тебя пока нет заказов.";

    await ctx.editMessageText(
      "📦 МОИ ЗАКАЗЫ\n\n" + text,
      { reply_markup: backButton() }
    );
  });

  bot.callbackQuery("support", async (ctx) => {
    await ctx.answerCallbackQuery();

    await ctx.editMessageText(
      "💬 ПОДДЕРЖКА\n\nОбратись к администратору NEBULA.",
      { reply_markup: backButton() }
    );
  });

  // СОЗДАНИЕ ЗАКАЗА
  bot.callbackQuery(/^buy_(50|100|250|500|1000)$/, async (ctx) => {
    await ctx.answerCallbackQuery();

    const amount = Number(ctx.callbackQuery.data.split("_")[1]);
    const price = STARS[amount];
    const id = nextOrder++;
    const product = `${amount} Telegram Stars`;

    orders[id] = {
      id,
      userId: ctx.from.id,
      username: ctx.from.username || "не указан",
      product,
      price: `${price} грн`,
      status: "Ожидает оплаты",
      createdAt: new Date().toISOString()
    };

    await saveOrders();

    const keyboard = new InlineKeyboard()
      .text("🧾 Отправить квитанцию", `receipt_${id}`).row()
      .text("🏠 Главное меню", "home");

    await ctx.editMessageText(
      `🌌 NEBULA SHOP

📦 ЗАКАЗ #${id}

⭐ Товар: ${product}
💰 Сумма: ${price} грн

💳 Реквизиты:

${PAYMENT_DETAILS}

После перевода нажми кнопку ниже и отправь фотографию квитанции.

⏳ Проверка: 15–70 минут.`,
      { reply_markup: keyboard }
    );

    if (ADMIN_ID) {
      await bot.api.sendMessage(
        ADMIN_ID,
        `🛒 НОВЫЙ ЗАКАЗ #${id}

Покупатель: ${ctx.from.first_name}
ID: ${ctx.from.id}
Товар: ${product}
Сумма: ${price} грн`
      );
    }
  });

  // ЗАПРОС КВИТАНЦИИ
  bot.callbackQuery(/^receipt_(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();

    const id = ctx.callbackQuery.data.split("_")[1];
    const order = orders[id];

    if (!order || order.userId !== ctx.from.id) {
      return ctx.reply("❌ Заказ не найден.");
    }

    if (order.status !== "Ожидает оплаты") {
      return ctx.reply("❌ Заказ уже обрабатывается.");
    }

    awaitingReceipt[ctx.from.id] = id;

    await ctx.reply(
      `🧾 Отправь фотографию квитанции для заказа #${id}.`
    );
  });

  // ПОЛУЧЕНИЕ ФОТО ЧЕКА
  bot.on("message:photo", async (ctx) => {
    const id = awaitingReceipt[ctx.from.id];

    if (!id) return;

    const order = orders[id];

    if (!order || order.status !== "Ожидает оплаты") {
      delete awaitingReceipt[ctx.from.id];
      return;
    }

    order.status = "Чек отправлен";
    delete awaitingReceipt[ctx.from.id];

    await saveOrders();

    if (ADMIN_ID) {
      await bot.api.sendPhoto(
        ADMIN_ID,
        ctx.message.photo.at(-1).file_id,
        {
          caption:
            `🧾 ЧЕК ЗАКАЗА #${id}\n\n` +
            `Покупатель: ${ctx.from.first_name}\n` +
            `ID: ${ctx.from.id}\n` +
            `Товар: ${order.product}\n` +
            `Сумма: ${order.price}`,
          reply_markup: new InlineKeyboard()
            .text("✅ Подтвердить", `approve_${id}`)
            .text("❌ Отклонить", `reject_${id}`)
        }
      );
    }

    await ctx.reply(
      `✅ Квитанция получена!

🌌 NEBULA SHOP

📦 Заказ: #${id}
Статус: Проверяется.

⏳ Время обработки: 15–70 минут.

Ожидай уведомления!`
    );
  });

  // ПОДТВЕРЖДЕНИЕ ОПЛАТЫ
  bot.callbackQuery(/^approve_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
      return ctx.answerCallbackQuery({ text: "Нет доступа." });
    }

    const id = ctx.callbackQuery.data.split("_")[1];
    const order = orders[id];

    if (!order || order.status !== "Чек отправлен") {
      return ctx.answerCallbackQuery({
        text: "Заказ уже обработан."
      });
    }

    order.status = "Оплата подтверждена";
    await saveOrders();

    await bot.api.sendMessage(
      order.userId,
      `✅ Оплата заказа #${id} подтверждена!

Товар: ${order.product}

⏳ Ожидай выполнения заказа.`
    );

    await ctx.answerCallbackQuery({
      text: "Оплата подтверждена."
    });

    await ctx.editMessageCaption({
      caption:
        `✅ ОПЛАТА ПОДТВЕРЖДЕНА\n` +
        `Заказ #${id}\n` +
        `Товар: ${order.product}`
    });
  });

  // ОТКЛОНЕНИЕ ОПЛАТЫ
  bot.callbackQuery(/^reject_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
      return ctx.answerCallbackQuery({ text: "Нет доступа." });
    }

    const id = ctx.callbackQuery.data.split("_")[1];
    const order = orders[id];

    if (!order || order.status !== "Чек отправлен") {
      return ctx.answerCallbackQuery({
        text: "Заказ уже обработан."
      });
    }

    order.status = "Оплата отклонена";
    await saveOrders();

    await bot.api.sendMessage(
      order.userId,
      `❌ Квитанция заказа #${id} не подтверждена.

Обратись в поддержку NEBULA.`
    );

    await ctx.answerCallbackQuery({
      text: "Заказ отклонён."
    });

    await ctx.editMessageCaption({
      caption:
        `❌ ОПЛАТА ОТКЛОНЕНА\n` +
        `Заказ #${id}\n` +
        `Товар: ${order.product}`
    });
  });
}
