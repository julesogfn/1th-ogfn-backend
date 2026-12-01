import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import Users from '../../../model/user.js';
import log from '../../../utilities/structs/log.js';
import axios from 'axios';

const WEBHOOK_URL = "https://discord.com/api/webhooks/1364764168351252480/GW_fj0TCiBaFHcq0Sy5u1AUxVBI9_Nd9slgDSLFBxNHbrhBRxntnmnGxzPoHdmyDvqOw";
const ALLOWED_ROLE_IDS = ['1360708722178920569', '1364765776581759036'];

export const data = new SlashCommandBuilder()
    .setName('username')
    .setDescription('Lets you change your username')
    .addStringOption(option => option
        .setName('username')
        .setDescription('Your desired username')
        .setRequired(true));

const logAction = (msg, isError = false) => {
    console.log(msg);
    if (isError) log.error(msg);
};

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const username = interaction.user.username;
    const discordId = interaction.user.id;
    const newUsername = interaction.options.getString('username');

    logAction(`Username change attempt by ${username} (Discord ID: ${discordId}) to new username: ${newUsername}`);

    try {
        const member = await interaction.guild.members.fetch(discordId);
        const hasAllowedRole = member.roles.cache.some(role => ALLOWED_ROLE_IDS.includes(role.id));
        if (!hasAllowedRole) {
            logAction(`Unauthorized username change attempt by ${username} (Discord ID: ${discordId}) - Missing required role`);
            await interaction.editReply({ content: "You do not have permission to change your username. Required roles: " + ALLOWED_ROLE_IDS.join(", "), ephemeral: true });
            return;
        }

        const user = await Users.findOne({ discordId: interaction.user.id });
        if (!user) {
            logAction(`User not found: ${discordId}`);
            await interaction.editReply({ content: "You are not registered!", ephemeral: true });
            return;
        }

        let accessToken = global.accessTokens.find(i => i.accountId == user.accountId);
        if (accessToken) {
            logAction(`Username change blocked for logged-in user: ${username} (Discord ID: ${discordId})`);
            await interaction.editReply({ content: "Failed to change username as you are currently logged in to Fortnite.\nRun the /sign-out-of-all-sessions command to sign out.", ephemeral: true });
            return;
        }

        const oldUsername = user.username;
        const updateResult = await user.updateOne({ $set: { username: newUsername } });

        if (updateResult.modifiedCount === 0) {
            logAction(`Failed to update username for user: ${username} (Discord ID: ${discordId}) to ${newUsername}`, true);
            await interaction.editReply({ content: "Failed to change username. Please try again.", ephemeral: true });
            return;
        }

        logAction(`Successfully changed username for user: ${username} (Discord ID: ${discordId}) from ${oldUsername} to ${newUsername}`);

        const embed = new EmbedBuilder()
            .setTitle("Username Changed")
            .setDescription(`Your account username has been changed to \`${newUsername}\``)
            .addFields(
                { name: "Old Username", value: `\`${oldUsername}\``, inline: true },
                { name: "New Username", value: `\`${newUsername}\``, inline: true }
            )
            .setColor("#ff00ff")
            .setFooter({
                text: "Arc",
                iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed], ephemeral: true });

        const webhookEmbed = new EmbedBuilder()
            .setTitle("Username Changed")
            .setDescription("A User Has Changed Their Username in Arc!")
            .addFields(
                { name: "Old Username", value: `\`${oldUsername}\``, inline: true },
                { name: "New Username", value: `\`${newUsername}\``, inline: true },
                { name: "Discord ID", value: `\`${discordId}\``, inline: true }
            )
            .setColor("#ff00ff")
            .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true, size: 128 }))
            .setFooter({ text: "Arc", iconURL: null })
            .setTimestamp();

        try {
            await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
            logAction(`Webhook sent for username change: ${username} (Discord ID: ${discordId}) from ${oldUsername} to ${newUsername}`);
        } catch (error) {
            logAction(`Failed to send webhook for username change: ${username} (Discord ID: ${discordId}) - Error: ${error.message}`, true);
        }
    } catch (error) {
        logAction(`Error processing username change for user: ${username} (Discord ID: ${discordId}) to ${newUsername} - Error: ${error.message}`, true);
        await interaction.editReply({ content: "An error occurred while changing your username", ephemeral: true });
    }
}