import path from "path";
import fs from "fs";
import { dirname } from 'dirname-filename-esm';
import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import Users from '../../../model/user.js';
import Profiles from '../../../model/profiles.js';
import destr from "destr";
import log from '../../../utilities/structs/log.js';
import axios from 'axios';

const WEBHOOK_URL = "https://discord.com/api/webhooks/1364764168351252480/GW_fj0TCiBaFHcq0Sy5u1AUxVBI9_Nd9slgDSLFBxNHbrhBRxntnmnGxzPoHdmyDvqOw";

export const data = new SlashCommandBuilder()
    .setName('addall')
    .setDescription('Allows you to give a user all cosmetics. Note: This will reset all your lockers to default')
    .addUserOption(option => option
        .setName('user')
        .setDescription('The user you want to give the cosmetic to')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false);

const logAction = (msg, isError = false) => {
    console.log(msg);
    if (isError) log.error(msg);
};

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const selectedUser = interaction.options.getUser('user');
    const selectedUserId = selectedUser?.id;
    const targetUsername = selectedUser?.username;
    const executedByUsername = interaction.user.username;
    const executedById = interaction.user.id;
    const __dirname = dirname(import.meta);

    logAction(`Addall attempt by ${executedByUsername} (Discord ID: ${executedById}) for ${targetUsername} (Discord ID: ${selectedUserId})`);

    try {
        const user = await Users.findOne({ discordId: selectedUserId }).lean();
        if (!user) {
            logAction(`User not found: ${selectedUserId} - Attempted by ${executedByUsername} (Discord ID: ${executedById})`);
            await interaction.editReply({ content: "That user does not own an account", ephemeral: true });
            return;
        }

        const profile = await Profiles.findOne({ accountId: user.accountId }).lean();
        if (!profile) {
            logAction(`Profile not found for user: ${targetUsername} (Discord ID: ${selectedUserId}) - Attempted by ${executedByUsername} (Discord ID: ${executedById})`);
            await interaction.editReply({ content: "That user does not have a profile", ephemeral: true });
            return;
        }

        let allItems;
        try {
            allItems = destr(fs.readFileSync(path.join(__dirname, "../../../../Config/DefaultProfiles/allathena.json"), 'utf8'));
        } catch (error) {
            logAction(`Failed to read or parse allathena.json for user: ${targetUsername} (Discord ID: ${selectedUserId}) - Error: ${error.message} - Attempted by ${executedByUsername} (Discord ID: ${executedById})`, true);
            await interaction.editReply({ content: "Failed to parse allathena.json", ephemeral: true });
            return;
        }

        if (!allItems || !allItems.items) {
            logAction(`Invalid allathena.json data for user: ${targetUsername} (Discord ID: ${selectedUserId}) - Attempted by ${executedByUsername} (Discord ID: ${executedById})`, true);
            await interaction.editReply({ content: "Invalid allathena.json data", ephemeral: true });
            return;
        }

        const updateResult = await Profiles.findOneAndUpdate(
            { accountId: user.accountId },
            { $set: { "profiles.athena.items": allItems.items } },
            { new: true }
        );

        if (!updateResult) {
            logAction(`Failed to update profile for user: ${targetUsername} (Discord ID: ${selectedUserId}) - Attempted by ${executedByUsername} (Discord ID: ${executedById})`, true);
            await interaction.editReply({ content: "Failed to add cosmetics to the account", ephemeral: true });
            return;
        }

        logAction(`Successfully added all cosmetics to user: ${targetUsername} (Discord ID: ${selectedUserId}) by ${executedByUsername} (Discord ID: ${executedById})`);

        const embed = new EmbedBuilder()
            .setTitle("Cosmetics Added")
            .setDescription(`All cosmetics have been added to user with Discord ID ${selectedUserId}`)
            .addFields(
                { name: "User", value: `\`${targetUsername}\``, inline: true },
                { name: "Added By", value: `\`${executedByUsername}\` (ID: ${executedById})`, inline: true }
            )
            .setColor("#00cc00")
            .setFooter({
                text: "Arc",
                iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
            })
            .setTimestamp
            .setTimestamp();

        await interaction.editReply({ embeds: [embed], ephemeral: true });

        const webhookEmbed = new EmbedBuilder()
            .setTitle("All Cosmetics Added")
            .setDescription("A User Has Been Granted All Cosmetics in Arc!")
            .addFields(
                { name: "User", value: `\`${targetUsername}\``, inline: true },
                { name: "Discord ID", value: `\`${selectedUserId}\``, inline: true },
                { name: "Added By", value: `\`${executedByUsername}\` (ID: ${executedById})`, inline: true }
            )
            .setColor("#00cc00")
            .setThumbnail(selectedUser?.displayAvatarURL({ dynamic: true, size: 128 }))
            .setFooter({ text: "Arc", iconURL: null })
            .setTimestamp();

        try {
            await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
            logAction(`Webhook sent for adding all cosmetics to user: ${targetUsername} by ${executedByUsername}`);
        } catch (error) {
            logAction(`Failed to send webhook for adding all cosmetics to user: ${targetUsername} by ${executedByUsername} - Error: ${error.message}`, true);
        }

        try {
            await selectedUser?.send({
                content: `All cosmetics have been added to your account by ${executedByUsername}.`,
            });
            logAction(`Message sent to user: ${targetUsername} by ${executedByUsername}`);
        } catch (error) {
            logAction(`Failed to send message to user: ${targetUsername} by ${executedByUsername} - Error: ${error.message}`, true);
        }
    } catch (error) {
        logAction(`Error processing addall for user: ${targetUsername} (Discord ID: ${selectedUserId}) - Error: ${error.message} - Attempted by ${executedByUsername} (Discord ID: ${executedById})`, true);
        await interaction.editReply({ content: "An error occurred while adding cosmetics", ephemeral: true });
    }
}