
import { InlineKeyboard } from "grammy";

const orders = new Map();
const waiting = new Map();
let nextOrder = 1001;

const keyboard = () => new InlineKeyboard()
  .text("⭐ Купить Stars", "stars").row()
  .text("💎 Premium", "premium")
  .text("💠 GRAM", "gram").row()
  .text("🧮 Калькулятор", "calc")
  .text("👤 Профиль", "profile").row()
  .text("📦 Мои заказы", "orders")
  .text("💬 Поддержка", "support");

export function registerCommands(bot) {
  const adminId = process.env.ADMIN_ID;

  bot.command("start", async (ctx) => {
    await ctx.reply(
      `🌌 NEBULA SHOP

Добро пожаловать, ${ctx.from.first_name}!

⭐ Telegram Stars
💎 Telegram Premium
💠 GRAM

Выбирай нужный раздел:`,
      { reply_markup: keyboard() }
    );
  });

  bot.command("help", ctx =>
    ctx.reply("🌌 NEBULA SHOP\n/start — главное меню")
  );

  bot.callbackQuery("stars", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText("⭐ TELEGRAM STARS\n\nВыбери количество:", {
      reply_markup: new InlineKeyboard()
        .text("50 ⭐", "buy_50")
        .text("100 ⭐", "buy_100").row()
        .text("250 ⭐", "buy_250")
        .text("500 ⭐", "buy_500").row()
        .text("⬅️ Назад", "home")
    });
  });

  bot.callbackQuery("premium", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText("💎 TELEGRAM PREMIUM\n\nВыбери подписку:", {
      reply_markup: new InlineKeyboard()
        .text("3 месяца", "buy_premium3").row()
        .text("6 месяцев", "buy_premium6").row()
        .text("12 месяцев", "buy_premium12").row()
        .text("⬅️ Назад", "home")
    });
  });

  bot.callbackQuery("gram", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "💠 GRAM\n\nКаталог GRAM скоро появится.",
      { reply_markup: new InlineKeyboard().text("⬅️ Назад", "home") }
    );
  });

  bot.callbackQuery(/^buy_/, async ctx => {
    await ctx.answerCallbackQuery();

    const id = nextOrder++;
    const product = ctx.callbackQuery.data.replace("buy_", "");

    orders.set(id, {
      user: ctx.from.id,
      product,
      status: "Ожидает оплаты"
    });

    waiting.set(ctx.from.id, id);

    await ctx.editMessageText(
      `📦 ЗАКАЗ #${id}

Товар: ${product}

⏳ После подтверждения оплаты обработка заказа занимает 15–70 минут.

Для продолжения отправь сообщение администратору и дождись реквизитов оплаты.`,
      {
        reply_markup: new InlineKeyboard()
          .text("💬 Поддержка", "support")
          .text("🏠 Меню", "home")
      }
    );

    if (adminId) {
      await bot.api.sendMessage(
        adminId,
        `🛒 Новый заказ #${id}\nПокупатель: ${ctx.from.id}\nТовар: ${product}`
      );
    }
  });

  bot.callbackQuery("profile", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `👤 ПРОФИЛЬ\n\nИмя: ${ctx.from.first_name}\nID: ${ctx.from.id}\n🌌 NEBULA SHOP`,
      { reply_markup: new InlineKeyboard().text("⬅️ Назад", "home") }
    );
  });

  bot.callbackQuery("orders", async ctx => {
    await ctx.answerCallbackQuery();
    const mine = [...orders.entries()]
      .filter(([, o]) => o.user === ctx.from.id);

    const message = mine.length
      ? mine.map(([id, o]) => `#${id} — ${o.product}\n${o.status}`).join("\n\n")
      : "У тебя пока нет заказов.";

    await ctx.editMessageText("📦 МОИ ЗАКАЗЫ\n\n" + message, {
      reply_markup: new InlineKeyboard().text("⬅️ Назад", "home")
    });
  });

  bot.callbackQuery("calc", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText("🧮 КАЛЬКУЛЯТОР\n\nСкоро появится.", {
      reply_markup: new InlineKeyboard().text("⬅️ Назад", "home")
    });
  });

  bot.callbackQuery("support", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "🛠 ПОДДЕРЖКА\n\nНапиши администратору: @YOUR_USERNAME",
      { reply_markup: new InlineKeyboard().text("⬅️ Назад", "home") }
    );
  });

  bot.callbackQuery("home", async ctx => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText("🌌 NEBULA SHOP\n\nГлавное меню:", {
      reply_markup: keyboard()
    });
  });

  bot.on("message:photo", async ctx => {
    const id = waiting.get(ctx.from.id);
    if (!id) return ctx.reply("Сначала выбери товар в меню.");

    const order = orders.get(id);
    if (!order) return;

    order.status = "Чек отправлен";

    if (adminId) {
      await ctx.api.sendPhoto(adminId,
        ctx.message.photo.at(-1).file_id,
        {
          caption: `🧾 Чек заказа #${id}\nПокупатель: ${ctx.from.id}`,
          reply_markup: new InlineKeyboard()
            .text("✅ Подтвердить", `approve_${id}`)
            .text("❌ Отклонить", `reject_${id}`)
        }
      );
    }

    await ctx.reply(
      "✅ Чек получен!\n\n⏳ Ожидайте поступления заказа в течение 15–70 минут."
    );
    waiting.delete(ctx.from.id);
  });

  bot.callbackQuery(/^approve_/, async ctx => {
    if (String(ctx.from.id) !== String(adminId))
      return ctx.answerCallbackQuery({ text: "Нет доступа" });

    const id = Number(ctx.callbackQuery.data.split("_")[1]);
    const order = orders.get(id);
    if (!order) return ctx.answerCallbackQuery();

    order.status = "Выполнен";
    await bot.api.sendMessage(order.user,
      `🎉 Заказ #${id} выполнен!\n\nСпасибо за покупку в NEBULA SHOP!`
    );
    await ctx.answerCallbackQuery({ text: "Заказ подтверждён" });
    await ctx.editMessageCaption({
      caption: `✅ Заказ #${id} подтверждён.`
    });
  });

  bot.callbackQuery(/^reject_/, async ctx => {
    if (String(ctx.from.id) !== String(adminId))
      return ctx.answerCallbackQuery({ text: "Нет доступа" });

    const id = Number(ctx.callbackQuery.data.split("_")[1]);
    const order = orders.get(id);
    if (!order) return ctx.answerCallbackQuery();

    order.status = "Отклонён";
    await bot.api.sendMessage(order.user,
      `❌ Заказ #${id} отклонён. Обратитесь в поддержку.`
    );
    await ctx.answerCallbackQuery({ text: "Заказ отклонён" });
    await ctx.editMessageCaption({
      caption: `❌ Заказ #${id} отклонён.`
    });
  });
}
