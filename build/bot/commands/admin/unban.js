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
  .setName("unban")
  .setDescription("Unbans a user's account")
  .addUserOption((option) =>
    option
      .setName("user")
      .setDescription("The user whose account you want to unban")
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

  const discordId = interaction.options.getUser("user")?.id;
  const targetUsername = interaction.options.getUser("user")?.username;
  const unbannedByUsername = interaction.user.username;
  const unbannedById = interaction.user.id;

  logAction(`Unban attempt by ${unbannedByUsername} (Discord ID: ${unbannedById}) for ${targetUsername} (Discord ID: ${discordId})`);

  const targetUser = await Users.findOne({ discordId: discordId });
  let msg = "";

  if (!targetUser) {
    msg = "The account you entered does not exist in our database.";
    logAction(`User not found: ${discordId} - Attempted by ${unbannedByUsername} (Discord ID: ${unbannedById})`);
  } else if (targetUser.banned === false) {
    msg = "This account is not banned.";
    logAction(`Account already unbanned: ${discordId} - Attempted by ${unbannedByUsername} (Discord ID: ${unbannedById})`);
  }

  if (targetUser && targetUser.banned === true) {
    try {
      const updateResult = await targetUser.updateOne({
        $set: { banned: false },
      });

      if (updateResult.nModified > 0) {
        logAction(`Successfully unbanned user: ${targetUser.username} (Discord ID: ${discordId}) by ${unbannedByUsername} (Discord ID: ${unbannedById})`);

        let refreshToken = global.refreshTokens.findIndex(
          (i) => i.accountId == targetUser.accountId
        );
        if (refreshToken === -1) {
          global.refreshTokens.push({
            accountId: targetUser.accountId,
            token: "new_refresh_token",
          });
        }

        let accessToken = global.accessTokens.findIndex(
          (i) => i.accountId == targetUser.accountId
        );
        if (accessToken === -1) {
          global.accessTokens.push({
            accountId: targetUser.accountId,
            token: "new_access_token",
          });
        }

        if (accessToken === -1 || refreshToken === -1)
          await functions.UpdateTokens();

        const webhookEmbed = new EmbedBuilder()
          .setTitle("User Unbanned")
          .setDescription("A User Has Been Unbanned From Arc!")
          .addFields(
            { name: "User", value: `\`${targetUser.username}\``, inline: true },
            { name: "Discord ID", value: `\`${discordId}\``, inline: true },
            { name: "Unbanned By", value: `\`${unbannedByUsername}\` (ID: ${unbannedById})`, inline: true }
          )
          .setColor("#00cc00")
          .setThumbnail(interaction.options.getUser("user")?.displayAvatarURL({ dynamic: true, size: 128 }))
          .setFooter({ text: "Arc", iconURL: null })
          .setTimestamp();

        try {
          await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
          logAction(`Webhook sent for unbanning user: ${targetUser.username} by ${unbannedByUsername}`);
        } catch (error) {
          logAction(`Failed to send webhook for unbanning user: ${targetUser.username} by ${unbannedByUsername} - Error: ${error.message}`, true);
        }
      } else {
        msg = `Failed to update unban status for user: ${targetUser.username}`;
        logAction(`${msg} - Attempted by ${unbannedByUsername} (Discord ID: ${unbannedById})`, true);
      }
    } catch (error) {
      msg = `Error updating unban status for user: ${targetUser.username} (Discord ID: ${discordId}) - Error: ${error.message}`;
      logAction(`${msg} - Attempted by ${unbannedByUsername} (Discord ID: ${unbannedById})`, true);
    }
  }

  const embed = new EmbedBuilder()
    .setTitle("Account unbanned")
    .setDescription(`User with Discord ID ${discordId} has been unbanned`)
    .addFields(
      { name: "Unbanned By", value: `\`${unbannedByUsername}\` (ID: ${unbannedById})`, inline: true }
    )
    .setColor("#00cc00")
    .setFooter({
      text: "Arc",
      iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
    })
    .setTimestamp();

  await interaction.editReply({ content: msg || "", embeds: [embed] });

  if (targetUser && targetUser.banned === true) {
    try {
      await interaction.options.getUser("user")?.send({
        content: `Your account has been **UNBANNED** \nJoin our community: https://discord.gg/EYwCYZy8yf`,
      });
      logAction(`Message sent to unbanned user: ${targetUser.username} by ${unbannedByUsername}`);
    } catch (error) {
      logAction(`Failed to send message to unbanned user: ${targetUser.username} by ${unbannedByUsername} - Error: ${error.message}`, true);
    }
  }
}