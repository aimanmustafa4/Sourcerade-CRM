<?php

namespace App\Enums;

enum ActivityType: string
{
    case Note = 'note';
    case StageChange = 'stage_change';
    case Email = 'email';
    case Call = 'call';
    case Task = 'task';
    case System = 'system';
}
