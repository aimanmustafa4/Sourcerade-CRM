<?php

namespace App\Enums;

enum ReplyClassification: string
{
    case Interested = 'interested';
    case Question = 'question';
    case NotInterested = 'not_interested';
    case OutOfOffice = 'out_of_office';
    case Bounce = 'bounce';
}
