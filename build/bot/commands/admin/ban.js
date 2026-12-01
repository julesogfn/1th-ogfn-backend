import {
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import Users from "../../../model/user.js";
import functions from "../../../utilities/structs/functions.js";
import log from "../../../utilities/structs/log.js";
import axios from "axios";

const WEBHOOK_URL = "https://discord.com/api/webhooks/1364764168351252480/GW_fj0TCiBaFHcq0Sy5u1AUxVBI9_Nd9slgDSLFBxNHbrhBRxntnmnGxzPoHdmyDvqOw";

export const data = new SlashCommandBuilder()
  .setName("ban")
  .setDescription("Bans a users account")
  .addUserOption((option) =>
    option
      .setName("user")
      .setDescription("The user whose account you want to ban")
      .setRequired(true)
  )
  .addStringOption((option) =>
    option
      .setName("reason")
      .setDescription("The reason for banning the account")
      .setRequired(true)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
  .setDMPermission(false);

const logAction = (msg, isError = false) => {
  console.log(msg);
  if (isError) log.error(msg);
};

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const reason = interaction.options.getString("reason");
  const discordId = interaction.options.getUser("user")?.id;
  const targetUsername = interaction.options.getUser("user")?.username;
  const bannedByUsername = interaction.user.username;
  const bannedById = interaction.user.id;

  logAction(`Ban attempt by ${bannedByUsername} (Discord ID: ${bannedById}) for ${targetUsername} (Discord ID: ${discordId}) - Reason: ${reason}`);

  const targetUser = await Users.findOne({ discordId: discordId });
  let msg = "";

  if (!targetUser) {
    msg = "The account you entered does not exist in our database.";
    logAction(`User not found: ${discordId} - Attempted by ${bannedByUsername} (Discord ID: ${bannedById})`);
  } else if (targetUser.banned === true) {
    msg = "This account is already banned.";
    logAction(`Account already banned: ${discordId} - Attempted by ${bannedByUsername} (Discord ID: ${bannedById})`);
  }

  if (targetUser && targetUser.banned !== true) {
    try {
      const updateResult = await targetUser.updateOne({
        $set: { banned: true },
      });

      if (updateResult.nModified > 0) {
        logAction(`Successfully banned user: ${targetUser.username} (Discord ID: ${discordId}) by ${bannedByUsername} (Discord ID: ${bannedById}) - Reason: ${reason}`);

        let refreshToken = global.refreshTokens.findIndex(
          (i) => i.accountId == targetUser.accountId
        );
        if (refreshToken !== -1) global.refreshTokens.splice(refreshToken, 1);

        let accessToken = global.accessTokens.findIndex(
          (i) => i.accountId == targetUser.accountId
        );
        if (accessToken !== -1) {
          global.accessTokens.splice(accessToken, 1);
          let xmppClient = global.Clients.find(
            (client) => client.accountId == targetUser.accountId
          );
          if (xmppClient) xmppClient.client.close();
        }
        if (accessToken !== -1 || refreshToken !== -1)
          await functions.UpdateTokens();

        const webhookEmbed = new EmbedBuilder()
          .setTitle("User Banned")
          .setDescription("A User Has Been Banned From Arc!")
          .addFields(
            { name: "User", value: `\`${targetUser.username}\``, inline: true },
            { name: "Discord ID", value: `\`${discordId}\``, inline: true },
            { name: "Banned By", value: `\`${bannedByUsername}\` (ID: ${bannedById})`, inline: true },
            { name: "Reason", value: reason, inline: false }
          )
          .setColor("#ff0000")
          .setThumbnail(interaction.options.getUser("user")?.displayAvatarURL({ dynamic: true, size: 128 }))
          .setFooter({ text: "Arc", iconURL: null })
          .setTimestamp();

        try {
          await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
          logAction(`Webhook sent for banning user: ${targetUser.username} by ${bannedByUsername}`);
        } catch (error) {
          logAction(`Failed to send webhook for banning user: ${targetUser.username} by ${bannedByUsername} - Error: ${error.message}`, true);
        }
      } else {
        msg = `Failed to update ban status for user: ${targetUser.username}`;
        logAction(`${msg} - Attempted by ${bannedByUsername} (Discord ID: ${bannedById})`, true);
      }
    } catch (error) {
      msg = `Error updating ban status for user: ${targetUser.username} (Discord ID: ${discordId}) - Error: ${error.message}`;
      logAction(`${msg} - Attempted by ${bannedByUsername} (Discord ID: ${bannedById})`, true);
    }
  }

  const embed = new EmbedBuilder()
    .setTitle("Account banned")
    .setDescription(`User with Discord ID ${discordId} has been banned`)
    .addFields(
      { name: "Reason", value: reason, inline: true },
      { name: "Banned By", value: `${bannedByUsername} (ID: ${bannedById})`, inline: true }
    )
    .setColor("#9BB6F1")
    .setFooter({
      text: "Arc",
      iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
    })
    .setTimestamp();

  await interaction.editReply({ content: msg || "", embeds: [embed] });

  if (targetUser && targetUser.banned !== true) {
    try {
      await interaction.options.getUser("user")?.send({
        content: `Your account has been **BANNED** For ||${reason}||\nYou Can Appeal At: https://discord.gg/W5RAwwNB`,
      });
      logAction(`Message sent to banned user: ${targetUser.username} by ${bannedByUsername}`);
    } catch (error) {
      logAction(`Failed to send message to banned user: ${targetUser.username} by ${bannedByUsername} - Error: ${error.message}`, true);
    }
  }
}